import 'server-only';
import nodemailer from 'nodemailer';
import type Mail from 'nodemailer/lib/mailer';
import { z } from 'zod';
import { AppError } from './errors';
import { mailConfiguration } from './mailConfiguration';
import { logEvent, safeErrorCode } from './logging';
import { careerRouting } from './careerRouting';
import type { CareerStoreId } from '../careerStores';

const unavailableMessage = 'Não foi possível enviar agora. Tente novamente mais tarde.';

function configurationError(env: Record<string, string | undefined> = process.env) {
  logEvent('error', 'mail.configuration.unavailable', {
    errorCode: 'MAIL_NOT_CONFIGURED',
    mailConfiguration: mailConfiguration(env),
  });
  return new AppError(503, unavailableMessage, 'MAIL_NOT_CONFIGURED');
}

export function createMailTransport(env: Record<string, string | undefined> = process.env) {
  const { valid } = mailConfiguration(env);
  if (!valid.SMTP_HOST || !valid.SMTP_PORT || !valid.SMTP_USER || !valid.SMTP_PASS) {
    throw configurationError(env);
  }
  const port = Number(env.SMTP_PORT || 587);
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    disableFileAccess: true,
    disableUrlAccess: true,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 30000,
    logger: false,
    debug: false,
  });
}

type MailDestination = 'SAC_EMAIL' | { careerStoreId: CareerStoreId };

export function mailOptions(destination: MailDestination, options: Mail.Options): Mail.Options {
  const routing = typeof destination === 'object' ? careerRouting(destination.careerStoreId) : null;
  const to = routing?.to ?? process.env.SAC_EMAIL;
  if (!to || !z.string().email().safeParse(to).success) {
    throw configurationError();
  }
  return {
    ...options,
    ...(routing ? { cc: routing.cc, bcc: undefined, replyTo: undefined, envelope: undefined } : {}),
    from: { name: 'Site Salina', address: process.env.SMTP_USER || '' },
    to,
  };
}

export async function sendContactMail(destination: MailDestination, options: Mail.Options) {
  const message = mailOptions(destination, options);
  const transport = createMailTransport();
  try {
    const result = await transport.sendMail(message);
    if (
      !Array.isArray(result.accepted) ||
      result.accepted.length === 0 ||
      result.rejected?.length
    ) {
      throw new AppError(503, unavailableMessage, 'SMTP_SEND_FAILED');
    }
  } catch (error) {
    throw mailFailure(error);
  } finally {
    transport.close();
  }
}

function mailFailure(error: unknown) {
  if (error instanceof AppError) throw error;
  const failure = error as { code?: unknown; responseCode?: unknown } | null;
  // Nodemailer's transport can close before its SMTP connection supplies a code.
  const smtpCode = safeErrorCode(
    !failure?.code &&
      error instanceof Error &&
      ['Connection closed', 'Unexpected socket close'].includes(error.message)
      ? 'ECONNECTION'
      : failure?.code,
  );
  const errorCode =
    smtpCode === 'EAUTH'
      ? 'SMTP_AUTH_FAILED'
      : [
            'ECONNECTION',
            'ECONNREFUSED',
            'ECONNRESET',
            'ETIMEDOUT',
            'ESOCKET',
            'ETLS',
            'EDNS',
            'ENOTFOUND',
            'EAI_AGAIN',
            'EREQUIRETLS',
          ].includes(smtpCode)
        ? 'SMTP_CONNECTION_FAILED'
        : smtpCode === 'INTERNAL_ERROR'
          ? 'INTERNAL_ERROR'
          : 'SMTP_SEND_FAILED';
  return new AppError(errorCode === 'INTERNAL_ERROR' ? 500 : 503, unavailableMessage, errorCode, {
    smtpCode,
    smtpStatus: typeof failure?.responseCode === 'number' ? failure.responseCode : undefined,
  });
}

export async function verifyMailConnection(env: Record<string, string | undefined> = process.env) {
  let transport: ReturnType<typeof createMailTransport> | undefined;
  try {
    transport = createMailTransport(env);
    await transport.verify();
    return { ok: true as const };
  } catch (error) {
    const failure = error instanceof AppError ? error : mailFailure(error);
    return { ok: false as const, errorCode: failure.code, ...failure.diagnostics };
  } finally {
    transport?.close();
  }
}

export function contactField(form: FormData, name: string, max = 200, required = false) {
  const value = form.get(name);
  if (value instanceof File) throw new AppError(400, 'Campo de texto inválido.', 'INVALID_FORM');
  const text = String(value || '').trim();
  if (text.length > max || (required && !text))
    throw new AppError(400, 'Confira os campos do formulário.', 'INVALID_FORM');
  return text;
}

export function contactEmail(form: FormData) {
  const value = contactField(form, 'email', 254, true);
  if (!z.string().email().safeParse(value).success)
    throw new AppError(400, 'Informe um e-mail válido.', 'INVALID_FORM');
  return value;
}

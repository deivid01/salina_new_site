import 'server-only';
import nodemailer from 'nodemailer';
import type Mail from 'nodemailer/lib/mailer';
import { z } from 'zod';
import { AppError } from './errors';

export function createMailTransport() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new AppError(503, 'O envio de e-mail ainda não está configurado.', 'SMTP_NOT_CONFIGURED');
  }
  const port = Number(process.env.SMTP_PORT || 587);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    disableFileAccess: true,
    disableUrlAccess: true,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 30000,
  });
}

export function mailOptions(
  destination: 'SAC_EMAIL' | 'RH_EMAIL',
  options: Mail.Options,
): Mail.Options {
  const to = process.env[destination];
  if (!to || !z.string().email().safeParse(to).success) {
    throw new AppError(
      503,
      'O destinatário do formulário ainda não está configurado.',
      'SMTP_NOT_CONFIGURED',
    );
  }
  return { ...options, from: { name: 'Site Salina', address: process.env.SMTP_USER || '' }, to };
}

export function contactField(form: FormData, name: string, max = 200, required = false) {
  const value = form.get(name);
  if (value instanceof File) throw new AppError(400, 'Campo de texto inválido.');
  const text = String(value || '').trim();
  if (text.length > max || (required && !text))
    throw new AppError(400, 'Confira os campos do formulário.');
  return text;
}

export function contactEmail(form: FormData) {
  const value = contactField(form, 'email', 254, true);
  if (!z.string().email().safeParse(value).success)
    throw new AppError(400, 'Informe um e-mail válido.');
  return value;
}

import { z } from 'zod';

export const MAIL_VARIABLES = [
  'SMTP_HOST',
  'SMTP_PORT',
  'SMTP_USER',
  'SMTP_PASS',
  'RH_EMAIL',
  'SAC_EMAIL',
] as const;

export function mailConfiguration(env: Record<string, string | undefined> = process.env) {
  const presence = Object.fromEntries(
    MAIL_VARIABLES.map((name) => [name, Boolean(env[name])]),
  ) as Record<(typeof MAIL_VARIABLES)[number], boolean>;
  const port = Number(env.SMTP_PORT || 587);
  const valid = {
    SMTP_HOST: Boolean(env.SMTP_HOST && /^[a-zA-Z0-9.:[\]-]+$/.test(env.SMTP_HOST)),
    SMTP_PORT: Number.isInteger(port) && port > 0 && port <= 65535,
    SMTP_USER: z.string().email().safeParse(env.SMTP_USER).success,
    SMTP_PASS: presence.SMTP_PASS,
    RH_EMAIL: z.string().email().safeParse(env.RH_EMAIL).success,
    SAC_EMAIL: z.string().email().safeParse(env.SAC_EMAIL).success,
  };
  const transportConfigured =
    valid.SMTP_HOST && valid.SMTP_PORT && valid.SMTP_USER && valid.SMTP_PASS;
  return {
    presence,
    valid,
    careersConfigured: transportConfigured && valid.RH_EMAIL,
    sacConfigured: transportConfigured && valid.SAC_EMAIL,
  };
}

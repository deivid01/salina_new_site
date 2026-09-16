import { loadEnvConfig } from '@next/env';
// Operational commands default to production, including cPanel Terminal without exported variables.
if (!process.env.NODE_ENV) Object.assign(process.env, { NODE_ENV: 'production' });
loadEnvConfig(process.cwd(), process.env.NODE_ENV === 'development');

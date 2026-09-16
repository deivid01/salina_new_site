import nextEnv from '@next/env';
import { createRequire } from 'node:module';

process.env.NODE_ENV = 'production';
nextEnv.loadEnvConfig(process.cwd());
const require = createRequire(import.meta.url);
const host = process.env.HOST || '0.0.0.0';
const port = Number(process.env.PORT || 43127);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT inválida.');
console.info(
  JSON.stringify({
    timestamp: new Date().toISOString(),
    level: 'info',
    event: 'application.starting',
  }),
);
// Use Next's CLI in this process so systemd signals reach the actual server.
process.argv = [
  process.execPath,
  require.resolve('next/dist/bin/next'),
  'start',
  '--hostname',
  host,
  '--port',
  String(port),
];
require('next/dist/bin/next');

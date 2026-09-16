const { createServer } = require('node:http');
const path = require('node:path');

function event(level, name) {
  console[level](JSON.stringify({ timestamp: new Date().toISOString(), level, event: name }));
}

async function start({ nextFactory = require('next'), passenger = global.PhusionPassenger } = {}) {
  process.env.NODE_ENV = 'production';
  process.chdir(__dirname);
  require('@next/env').loadEnvConfig(__dirname);
  if (passenger) passenger.configure({ autoInstall: false });

  // Passenger owns its Unix socket. PORT is only used by other process managers/local smoke tests.
  const supplied = process.env.PORT;
  const endpoint = passenger
    ? 'passenger'
    : supplied && /^\d+$/.test(supplied)
      ? Number(supplied)
      : supplied;
  if (
    !passenger &&
    !(typeof endpoint === 'number' && endpoint >= 1 && endpoint <= 65535) &&
    !(typeof endpoint === 'string' && path.isAbsolute(endpoint))
  )
    throw new Error('Passenger ou PORT (porta/socket fornecido pelo ambiente) obrigatório.');

  const origin = new URL(process.env.APP_ORIGIN);
  if (
    !['http:', 'https:'].includes(origin.protocol) ||
    origin.username ||
    origin.password ||
    origin.pathname !== '/' ||
    origin.search ||
    origin.hash
  )
    throw new Error('APP_ORIGIN inválido.');

  const server = createServer();
  const app = nextFactory({
    dev: false,
    dir: __dirname,
    hostname: origin.hostname,
    // Next uses this port to construct absolute redirects; it does not bind this public port.
    port: Number(origin.port || (origin.protocol === 'https:' ? 443 : 80)),
    httpServer: server,
  });
  await app.prepare();
  const handle = app.getRequestHandler();
  server.on('request', (req, res) => {
    req.headers['x-forwarded-proto'] = origin.protocol.slice(0, -1);
    Promise.resolve(handle(req, res)).catch(() => {
      event('error', 'application.request.failed');
      if (!res.headersSent) res.writeHead(500);
      res.end();
    });
  });

  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    event('info', 'application.stopping');
    const deadline = setTimeout(() => process.exit(1), 25000);
    deadline.unref();
    server.close(async () => {
      try {
        await app.close();
        process.exit(0);
      } catch {
        event('error', 'application.stop.failed');
        process.exit(1);
      }
    });
  };
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    if (typeof endpoint === 'number') server.listen(endpoint, '127.0.0.1', resolve);
    else server.listen(endpoint, resolve);
  });
  event('info', 'application.starting');
  return server;
}

module.exports = { start };
if (require.main === module || global.PhusionPassenger) {
  start().catch(() => {
    event('error', 'application.start.failed');
    process.exit(1);
  });
}

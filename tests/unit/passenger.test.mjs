import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const startup = fileURLToPath(new URL('../../app.js', import.meta.url));

test('wrapper fixa produção/origem HTTPS e drena requisição ao receber SIGTERM ou SIGINT', () => {
  for (const signal of ['SIGTERM', 'SIGINT']) {
    const script = `
      const assert = require('node:assert/strict');
      const http = require('node:http');
      (async () => {
        const probe = http.createServer();
        await new Promise(resolve => probe.listen(0, '127.0.0.1', resolve));
        const port = probe.address().port;
        await new Promise(resolve => probe.close(resolve));
        process.env.PORT = String(port);
        process.env.NODE_ENV = 'development';
        process.env.APP_ORIGIN = 'https://homolog.example.invalid';
        let completed = false;
        await require(${JSON.stringify(startup)}).start({ nextFactory: (options) => {
          assert.equal(process.env.NODE_ENV, 'production');
          assert.equal(options.dev, false);
          assert.equal(options.hostname, 'homolog.example.invalid');
          assert.equal(options.port, 443);
          return {
            prepare: async () => {},
            getRequestHandler: () => async (req, res) => {
              assert.equal(req.headers['x-forwarded-proto'], 'https');
              process.emit(${JSON.stringify(signal)});
              await new Promise(resolve => setTimeout(resolve, 20));
              completed = true;
              res.end('ok');
            },
            close: async () => { assert.equal(completed, true); console.log('drained'); },
          };
        }});
        http.get('http://127.0.0.1:' + port, res => res.resume());
      })().catch(() => process.exit(2));
    `;
    const result = spawnSync(process.execPath, ['-'], {
      input: script,
      encoding: 'utf8',
      timeout: 15000,
    });
    assert.equal(result.status, 0);
    assert.match(result.stdout, /drained/);
    assert.match(result.stdout, /application.stopping/);
  }
});

test('wrapper não abre porta padrão sem Passenger nem aceita PORT inválida', () => {
  for (const port of ['', '43127password', '-1', '65536']) {
    const script = `
      delete process.env.PORT;
      if (${JSON.stringify(port)}) process.env.PORT = ${JSON.stringify(port)};
      require(${JSON.stringify(startup)}).start({ nextFactory: () => { throw Error('unexpected'); } })
        .then(() => process.exit(2))
        .catch(error => { if (!error.message.includes('Passenger ou PORT')) process.exit(3); });
    `;
    assert.equal(
      spawnSync(process.execPath, ['-'], { input: script, encoding: 'utf8', timeout: 15000 })
        .status,
      0,
    );
  }
});

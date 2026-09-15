import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { PassThrough } from 'node:stream';
import { spawnSync } from 'node:child_process';
import {
  generatePasswordHash,
  readPasswordPair,
  validatePassword,
} from '../../scripts/admin-password.mjs';
import { verifyAdminPassword } from '../../lib/adminAuth.ts';

const password = randomBytes(24).toString('hex');

test('gerador rejeita menos de 12, mais de 1024 caracteres e confirmação diferente', () => {
  for (const length of [0, 1, 11, 1025]) {
    assert.throws(() => validatePassword('a'.repeat(length), 'a'.repeat(length)), /12 e 1024/);
  }
  assert.throws(() => validatePassword(password, `${password}x`), /não conferem/);
  for (const length of [12, 1024]) {
    assert.doesNotThrow(() => validatePassword('a'.repeat(length), 'a'.repeat(length)));
  }
});

test('hash gerado tem sal aleatório e é aceito pelo verificador real da aplicação', async () => {
  const previous = process.env.ADM_PASSWORD_HASH;
  try {
    const hash = await generatePasswordHash(password, password);
    assert.ok(/^scrypt:[a-f0-9]{32}:[a-f0-9]{128}$/.test(hash));
    assert.ok(hash !== (await generatePasswordHash(password, password)));
    process.env.ADM_PASSWORD_HASH = hash;
    assert.equal(await verifyAdminPassword(password), true);
    assert.equal(await verifyAdminPassword(`${password}x`), false);
  } finally {
    if (previous === undefined) delete process.env.ADM_PASSWORD_HASH;
    else process.env.ADM_PASSWORD_HASH = previous;
  }
});

async function readChunks(chunks) {
  const input = new PassThrough();
  let output = '';
  const result = readPasswordPair(input, (text) => {
    output += text;
  });
  for (const chunk of chunks) input.write(chunk);
  const pair = await result;
  assert.ok(!output.includes(password), 'A entrada não pode aparecer na saída.');
  assert.equal(input.listenerCount('data'), 0);
  return pair;
}

for (const separator of ['\r', '\n', '\r\n']) {
  test(`leitura preserva os dois valores com Enter ${JSON.stringify(separator)}`, async () => {
    const pair = await readChunks([`${password}${separator}${password}${separator}`]);
    assert.ok(pair.every((value) => value === password));
  });
}

test('regressão: LF atrasado do primeiro Enter não vira confirmação vazia', async () => {
  const pair = await readChunks([password, '\r', '\n', password, '\r', '\n']);
  assert.ok(pair.every((value) => value === password));
});

test('leitura mantém espaços/acentos, aceita colar, backspace e limpar linha', async () => {
  const value = `  ${password} ação \\ fim  `;
  const bytes = Buffer.from(value);
  const pair = await readChunks([
    'descartar\u0015',
    ...Array.from(bytes, (byte) => Buffer.from([byte])),
    '😀\u007fX\b\r\n',
    value,
    '\n',
  ]);
  assert.ok(pair.every((item) => item === value));
});

test('leitura cancela com Ctrl+C/EOF/erro e rejeita excesso sem ecoar a entrada', async () => {
  for (const action of [
    '\u0003',
    '\u0004',
    'a'.repeat(1025) + '\n\n',
    '\u001b[A',
    'end',
    'error',
  ]) {
    const input = new PassThrough();
    const result = readPasswordPair(input, () => {});
    if (action === 'end') input.end();
    else if (action === 'error') input.emit('error', new Error('falha simulada'));
    else input.write(action);
    await assert.rejects(result);
    assert.equal(input.listenerCount('data'), 0);
  }
});

test('CLI rejeita argumentos sem repetir seu conteúdo na saída', () => {
  const result = spawnSync(process.execPath, ['scripts/admin-hash.mjs', 'argumento-invalido'], {
    encoding: 'utf8',
  });
  assert.equal(result.status, 1);
  assert.ok(!result.stderr.includes('argumento-invalido'));
  assert.equal(result.stdout, '');
});

test(
  'CLI Linux em PTY: entrada oculta, scrypt válido e restauração do terminal',
  {
    skip: process.platform !== 'linux' ? 'Requer Linux e Python 3 com PTY.' : false,
    timeout: 120000,
  },
  () => {
    const result = spawnSync('python3', ['tests/tty/admin_hash.py'], {
      encoding: 'utf8',
      timeout: 110000,
    });
    assert.equal(result.status, 0, result.stderr || result.error?.message || 'Falha no teste PTY.');
  },
);

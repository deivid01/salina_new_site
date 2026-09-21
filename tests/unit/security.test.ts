import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, scryptSync } from 'node:crypto';
import { SignJWT } from 'jose';
import {
  getAdminUsers,
  getCredentialVersion,
  getJwtSecretBytes,
  verifyAdminPassword,
  verifyAdminToken,
  sessionCookieOptions,
  JWT_AUDIENCE,
  JWT_ISSUER,
} from '../../lib/adminAuth';
import { assertSameOrigin, limitedJson } from '../../lib/server/adminRequest';
import { parseRange } from '../../lib/server/serveFile';
import { editionInput, pdfUpload, storagePath } from '../../lib/server/storage';
import { readFile } from 'node:fs/promises';

const password = randomBytes(24).toString('hex');
const salt = randomBytes(16);
process.env.ADM_PASSWORD_HASH = `scrypt:${salt.toString('hex')}:${scryptSync(password, salt, 64).toString('hex')}`;
process.env.JWT_SECRET = randomBytes(48).toString('hex');
process.env.APP_ORIGIN = 'http://127.0.0.1:43127';
process.env.ADM_USERS = 'Administrador';

test('administradores exigem configuração explícita e preservam os usuários configurados', () => {
  const original = process.env.ADM_USERS;
  try {
    delete process.env.ADM_USERS;
    assert.throws(() => getAdminUsers(), /Configure ADM_USERS/);
    for (const empty of ['', ' ', ', ,']) {
      process.env.ADM_USERS = empty;
      assert.throws(() => getAdminUsers(), /Configure ADM_USERS/);
    }
    process.env.ADM_USERS = ' Operador QA , , Editor QA ';
    assert.deepEqual(getAdminUsers(), ['Operador QA', 'Editor QA']);
    process.env.ADM_USERS = 'Administrador';
    assert.deepEqual(getAdminUsers(), ['Administrador']);
  } finally {
    if (original === undefined) delete process.env.ADM_USERS;
    else process.env.ADM_USERS = original;
  }
});

test('senha usa scrypt com sal e rejeita senha incorreta', async () => {
  assert.equal(await verifyAdminPassword(password), true);
  assert.equal(await verifyAdminPassword('incorreta'), false);
});

test('JWT exige administrador, expiração, emissor, público e versão das credenciais', async () => {
  const token = (subject: string, version = getCredentialVersion(), exp = '1h') =>
    new SignJWT({ credentialVersion: version })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(subject)
      .setIssuer(JWT_ISSUER)
      .setAudience(JWT_AUDIENCE)
      .setIssuedAt()
      .setExpirationTime(exp)
      .sign(getJwtSecretBytes());
  assert.equal(await verifyAdminToken(await token('Administrador')), true);
  const validToken = await token('Administrador');
  delete process.env.ADM_USERS;
  try {
    assert.equal(await verifyAdminToken(validToken), false);
  } finally {
    process.env.ADM_USERS = 'Administrador';
  }
  assert.equal(await verifyAdminToken(await token('Desconhecido')), false);
  assert.equal(await verifyAdminToken(await token('Administrador', 'antiga')), false);
  assert.equal(
    await verifyAdminToken(await token('Administrador', getCredentialVersion(), '-1s')),
    false,
  );
  assert.equal(await verifyAdminToken('alterado'), false);
  const unsignedRole = await new SignJWT({ username: 'Administrador' })
    .setProtectedHeader({ alg: 'HS256' })
    .sign(getJwtSecretBytes());
  assert.equal(await verifyAdminToken(unsignedRole), false);
});

test('cookie funciona na LAN HTTP e exige Secure quando APP_ORIGIN usa HTTPS', () => {
  assert.equal(sessionCookieOptions().secure, false);
  process.env.APP_ORIGIN = 'https://salina.example';
  assert.equal(sessionCookieOptions().secure, true);
  assert.equal(sessionCookieOptions().httpOnly, true);
  assert.equal(sessionCookieOptions().sameSite, 'strict');
  process.env.APP_ORIGIN = 'http://127.0.0.1:43127';
});

test('mutações rejeitam Origin ausente, estrangeira ou Fetch Metadata cross-site', () => {
  assert.throws(() => assertSameOrigin(new Request('http://localhost')));
  assert.throws(() =>
    assertSameOrigin(
      new Request('http://localhost', { headers: { Origin: 'https://evil.example' } }),
    ),
  );
  assert.throws(() =>
    assertSameOrigin(
      new Request('http://localhost', {
        headers: { Origin: process.env.APP_ORIGIN!, 'Sec-Fetch-Site': 'cross-site' },
      }),
    ),
  );
  assert.doesNotThrow(() =>
    assertSameOrigin(
      new Request('http://localhost', { headers: { Origin: process.env.APP_ORIGIN! } }),
    ),
  );
});

test('limite real do corpo independe de Content-Length', async () => {
  await assert.rejects(
    limitedJson(
      new Request('http://localhost', {
        method: 'POST',
        body: JSON.stringify({ value: 'a'.repeat(100) }),
      }),
      30,
    ),
  );
  assert.deepEqual(
    await limitedJson(new Request('http://localhost', { method: 'POST', body: '{"value":1}' })),
    { value: 1 },
  );
  await assert.rejects(
    limitedJson(new Request('http://localhost', { method: 'POST', body: '{malformed' })),
  );
});

test('Range atende intervalos, sufixo, limite final e rejeita intervalos inválidos', () => {
  assert.deepEqual(parseRange('bytes=0-9', 100), { start: 0, end: 9 });
  assert.deepEqual(parseRange('bytes=90-', 100), { start: 90, end: 99 });
  assert.deepEqual(parseRange('bytes=-10', 100), { start: 90, end: 99 });
  assert.deepEqual(parseRange('bytes=90-999', 100), { start: 90, end: 99 });
  for (const value of [
    'bytes=100-',
    'bytes=9-2',
    'bytes=-0',
    'bytes=-',
    'bytes=1-2,4-5',
    'invalid',
  ])
    assert.equal(parseRange(value, 100), null);
});

test('armazenamento rejeita traversal, caminhos absolutos e extensões executáveis', () => {
  for (const value of ['../.env', '..\\.env', '/etc/passwd', 'C:\\secret', 'abc.pdf', 'a.exe'])
    assert.throws(() => storagePath(value));
});

test('PDF exige conteúdo, MIME e extensão válidos e limita o tamanho', async () => {
  const buffer = await readFile('public/jornal-semanal.pdf');
  const valid = await pdfUpload(
    new File([buffer], 'Jornal Semanal.pdf', { type: 'application/pdf' }),
  );
  assert.equal(valid.buffer.length, buffer.length);
  await assert.rejects(pdfUpload(new File([buffer], 'jornal.exe', { type: 'application/pdf' })));
  await assert.rejects(pdfUpload(new File(['<html>'], 'jornal.pdf', { type: 'application/pdf' })));
  await assert.rejects(pdfUpload(new File([buffer], 'jornal.pdf', { type: 'text/html' })));
  await assert.rejects(
    pdfUpload(
      new File([new Uint8Array(30 * 1024 * 1024 + 1)], 'jornal.pdf', { type: 'application/pdf' }),
    ),
  );
});

test('metadados rejeitam datas impossíveis, título vazio e normalizam no submit', () => {
  assert.equal(
    editionInput.safeParse({ title: 'Jornal', publicationDate: '2026-02-30', published: true })
      .success,
    false,
  );
  assert.equal(
    editionInput.safeParse({ title: ' ', publicationDate: '2026-09-12', published: true }).success,
    false,
  );
  assert.equal(
    editionInput.parse({
      title: '  Edição São João  ',
      publicationDate: '2026-09-12',
      published: false,
    }).title,
    'Edição São João',
  );
});

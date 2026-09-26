import { randomBytes, scryptSync } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtemp, mkdir, open } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import pg from 'pg';

const require = createRequire(import.meta.url);
const database = process.env.TEST_DATABASE_URL;
if (
  !database ||
  !new URL(database).pathname.endsWith('_test') ||
  !['localhost', '127.0.0.1', '[::1]'].includes(new URL(database).hostname)
)
  throw new Error(
    'TEST_DATABASE_URL deve apontar para um banco local exclusivo com nome terminado em _test.',
  );
const salt = randomBytes(16);
const password = randomBytes(24).toString('hex');
const work = await mkdtemp(path.join(os.tmpdir(), 'salina-e2e-'));
const origin = process.env.TEST_BASE_URL || 'http://127.0.0.1:43128';
const env = {
  ...process.env,
  DATABASE_URL: database,
  UPLOAD_DIR: path.join(work, 'uploads'),
  APP_ORIGIN: origin,
  APP_ENV: 'homologation',
  JWT_SECRET: randomBytes(48).toString('hex'),
  ADM_USERS: 'Administrador QA',
  ADM_PASSWORD_HASH: `scrypt:${salt.toString('hex')}:${scryptSync(password, salt, 64).toString('hex')}`,
  TEST_ADMIN_PASSWORD: password,
  TEST_BASE_URL: origin,
  HOST: '0.0.0.0',
  PORT: new URL(origin).port,
  NODE_ENV: 'production',
};
await mkdir('test-results', { recursive: true });
const log = await open(path.join(work, 'server.log'), 'w');
let server;
function command(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { env, stdio: 'inherit' });
    child.on('error', reject);
    child.on('exit', (code) =>
      code === 0 ? resolve() : reject(new Error(`Comando falhou (código ${code}): ${args[0]}`)),
    );
  });
}
async function start() {
  const startup = process.argv.includes('--cpanel')
    ? ['--require', './tests/fixtures/passenger.cjs', 'app.js']
    : ['scripts/start.mjs'];
  server = spawn(process.execPath, startup, {
    env,
    stdio: ['ignore', log.fd, log.fd],
  });
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null)
      throw new Error(
        `Servidor encerrou durante inicialização. Consulte ${path.join(work, 'server.log')}.`,
      );
    try {
      if ((await fetch(`${origin}/api/health?ready=1`)).ok) return;
    } catch {
      /* Server has not bound the port yet. */
    }
    await delay(250);
  }
  throw new Error(`Servidor não ficou pronto. Consulte ${path.join(work, 'server.log')}.`);
}
async function stop() {
  if (!server || server.exitCode !== null) return;
  const stopped = new Promise((resolve) => server.once('exit', resolve));
  server.kill('SIGTERM');
  await stopped;
}

try {
  // Only this dedicated test database is reset. Never use a production database URL here.
  const pool = new pg.Pool({ connectionString: database });
  const { rows } = await pool.query("SELECT to_regclass('public.newspaper_editions') AS name");
  if (rows[0].name)
    await pool.query(
      'TRUNCATE newspaper_editions, storage_garbage, admin_login_attempts, site_content',
    );
  const promotions = await pool.query("SELECT to_regclass('public.promotions') AS name");
  if (promotions.rows[0].name) await pool.query('TRUNCATE promotions');
  await pool.end();
  await command(['--conditions=react-server', '--import', 'tsx', 'scripts/migrate.ts']);
  await command(['--conditions=react-server', '--import', 'tsx', 'scripts/migrate.ts']);
  await start();
  await command([
    require.resolve('@playwright/test/cli'),
    'test',
    ...process.argv.slice(2).filter((arg) => arg !== '--cpanel'),
  ]);
  const beforeResponse = await fetch(`${origin}/api/jornal/atual/pdf`);
  if (![200, 404].includes(beforeResponse.status))
    throw new Error('Falha ao consultar PDF antes do reinício.');
  const before = await beforeResponse.arrayBuffer();
  const promotionFeed = await (await fetch(`${origin}/api/promocoes`)).json();
  const promotionImages = await Promise.all(
    promotionFeed.items.map(async (item) => ({
      url: item.imageUrl,
      bytes: Buffer.from(await (await fetch(`${origin}${item.imageUrl}`)).arrayBuffer()),
    })),
  );
  await stop();
  env.APP_ENV = 'production';
  await start();
  for (const route of ['/', '/ofertas', '/jornal', '/campanha', '/privacidade']) {
    const response = await fetch(`${origin}${route}`);
    if (response.headers.has('x-robots-tag'))
      throw new Error('Produção não deve herdar noindex de homologação.');
  }
  const environmentLogin = await fetch(`${origin}/api/adm/login`, {
    method: 'POST',
    headers: { Origin: env.APP_ORIGIN, 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: env.ADM_USERS, password }),
  });
  if (!environmentLogin.ok) throw new Error('Login para verificar ambiente falhou.');
  const cookie = environmentLogin.headers
    .getSetCookie()
    .map((value) => value.split(';')[0])
    .join('; ');
  const dashboard = await fetch(`${origin}/adm/dashboard`, { headers: { Cookie: cookie } });
  if (!dashboard.ok || !(await dashboard.text()).includes('Ambiente: PRODUÇÃO'))
    throw new Error('Painel não identificou produção em runtime.');
  console.log('Mesmo build em produção: badge correto e SEO sem noindex.');
  const afterResponse = await fetch(`${origin}/api/jornal/atual/pdf`);
  const after = await afterResponse.arrayBuffer();
  if (
    afterResponse.status !== beforeResponse.status ||
    !Buffer.from(before).equals(Buffer.from(after))
  )
    throw new Error('PDF mudou ou desapareceu após reinício.');
  console.log(
    beforeResponse.ok
      ? 'Persistência após reinício: PDF idêntico.'
      : 'Persistência após reinício: jornal continua ausente.',
  );
  const restoredPromotions = await (await fetch(`${origin}/api/promocoes`)).json();
  if (JSON.stringify(restoredPromotions.items) !== JSON.stringify(promotionFeed.items))
    throw new Error('Promoções mudaram após reinício.');
  for (const image of promotionImages) {
    const response = await fetch(`${origin}${image.url}`);
    if (!response.ok || !image.bytes.equals(Buffer.from(await response.arrayBuffer())))
      throw new Error('Imagem promocional mudou ou desapareceu após reinício.');
  }
  console.log(
    `Persistência após reinício: ${promotionImages.length} imagens promocionais idênticas.`,
  );
  if (process.argv.includes('--cpanel')) {
    await stop();
    env.APP_ORIGIN = 'https://homolog.example.invalid';
    await start();
    const redirect = await fetch(`${origin}/adm/dashboard`, {
      redirect: 'manual',
      headers: { 'X-Forwarded-Proto': 'http' },
    });
    // Next can return a same-origin relative Location; the browser keeps the public HTTPS origin.
    if (
      redirect.status !== 307 ||
      new URL(redirect.headers.get('location') || '', env.APP_ORIGIN).href !==
        `${env.APP_ORIGIN}/adm`
    )
      throw new Error('Redirecionamento Passenger não preservou a origem HTTPS pública.');
    const login = await fetch(`${origin}/api/adm/login`, {
      method: 'POST',
      headers: { Origin: env.APP_ORIGIN, 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: env.ADM_USERS, password }),
    });
    if (!login.ok || !/;\s*Secure(?:;|$)/i.test(login.headers.get('set-cookie') || ''))
      throw new Error('Login Passenger com origem HTTPS não definiu cookie Secure.');
    console.log('Origem HTTPS: redirecionamento público e cookie Secure aprovados.');
  }
  console.log(`Arquivos de teste: ${work}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await stop();
  await log.close();
}

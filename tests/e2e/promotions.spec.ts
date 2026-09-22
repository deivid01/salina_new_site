import { test, expect, request as requestFactory, type APIRequestContext } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import pg from 'pg';
import { toPromotionLocal, type Promotion } from '../../lib/promotions';

test.describe.configure({ mode: 'serial' });
let admin: APIRequestContext;
let image: Buffer;
let first: Promotion;
let second: Promotion;
let offer: Promotion;
const origin = process.env.TEST_BASE_URL!;
const date = (offset: number) => toPromotionLocal(new Date(Date.now() + offset).toISOString());
const day = 86400000;
async function create(kind: 'banner' | 'offer', title: string, extra: Record<string, string> = {}) {
  const response = await admin.post('/api/adm/promocoes', {
    multipart: {
      action: 'save',
      kind,
      title,
      description: '',
      imageAlt: `${title}: arte de teste de homologação`,
      ctaLabel: '',
      ctaUrl: '',
      publication: 'published',
      enabled: 'true',
      displayOrder: '0',
      startsAt: date(-day),
      endsAt: date(day),
      ...extra,
      image: { name: 'promo.jpg', mimeType: 'image/jpeg', buffer: image },
    },
  });
  expect(response.status(), await response.text()).toBe(200);
  return (await response.json()).item as Promotion;
}
async function action(item: Promotion, action: string, extra: Record<string, string> = {}) {
  const response = await admin.post('/api/adm/promocoes', {
    multipart: { id: item.id, action, ...extra },
  });
  expect(response.status()).toBe(200);
  return (await response.json()).item as Promotion;
}
async function setSchedule(item: Promotion, startSeconds: number, endSeconds: number) {
  const database = process.env.TEST_DATABASE_URL!;
  if (!new URL(database).pathname.endsWith('_test')) throw new Error('Somente banco de teste.');
  const pool = new pg.Pool({ connectionString: database });
  try {
    await pool.query(
      "UPDATE promotions SET starts_at=now()+$2*interval '1 second', ends_at=now()+$3*interval '1 second' WHERE id=$1",
      [item.id, startSeconds, endSeconds],
    );
  } finally {
    await pool.end();
  }
}
test.beforeAll(async () => {
  image = await readFile('public/imgs/banner-slide3.jpg');
  admin = await requestFactory.newContext({
    baseURL: origin,
    extraHTTPHeaders: { Origin: origin },
  });
  expect(
    (
      await admin.post('/api/adm/login', {
        data: { username: 'Administrador QA', password: process.env.TEST_ADMIN_PASSWORD },
      })
    ).status(),
  ).toBe(200);
});
test.afterAll(async () => {
  await admin?.dispose();
});

test('promoções: autenticação, CSRF, validação e feed vazio', async ({ request, page }) => {
  expect((await request.get('/api/adm/promocoes?kind=banner')).status()).toBe(401);
  expect((await request.post('/api/adm/promocoes')).status()).toBe(401);
  expect(
    (
      await admin.post('/api/adm/promocoes', { headers: { Origin: 'https://foreign.example' } })
    ).status(),
  ).toBe(403);
  expect((await admin.get('/api/adm/promocoes?kind=invalid')).status()).toBe(400);
  expect(
    (
      await admin.post('/api/adm/promocoes', { multipart: { action: 'save', kind: 'banner' } })
    ).status(),
  ).toBe(400);
  const feed = await request.get('/api/promocoes');
  expect(feed.headers()['cache-control']).toBe('no-store');
  expect((await feed.json()).items).toEqual([]);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Ofertas em destaque' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Confira nossas ofertas' })).toBeVisible();
});

test('servidor nunca publica futuros, expirados, rascunhos, desativados ou arquivados, inclusive mídia', async ({
  request,
}) => {
  const hidden = [
    await create('banner', 'Futura privada', { startsAt: date(day), endsAt: date(2 * day) }),
    await create('offer', 'Expirada privada', { startsAt: date(-2 * day), endsAt: date(-day) }),
    await create('offer', 'Desativada privada', { enabled: 'false' }),
    await create('banner', 'Rascunho privado', { publication: 'draft', startsAt: '', endsAt: '' }),
  ];
  const archived = await create('banner', 'Arquivada privada');
  await action(archived, 'archive');
  hidden.push(archived);
  first = await create('banner', 'Banner principal QA', {
    displayOrder: '2',
    ctaLabel: 'Consultar jornal',
    ctaUrl: '/jornal',
  });
  const feed = await (await request.get('/api/promocoes')).json();
  expect(feed.items.map((item: Promotion) => item.id)).toEqual([first.id]);
  expect(feed.nextTransitionAt).toBeTruthy();
  const html = await (await request.get('/')).text();
  expect(html).toContain(first.title);
  for (const item of hidden) {
    expect(html).not.toContain(item.title);
    expect((await request.get(item.imageUrl)).status()).toBe(404);
    expect((await admin.get(item.imageUrl)).status()).toBe(200);
  }
  expect(await (await request.get(first.imageUrl)).body()).toEqual(image);
});

test('painel cria oferta com prévia, preserva campos em erro, edita e descarta mudanças', async ({
  page,
}) => {
  await page.context().addCookies((await admin.storageState()).cookies);
  await page.goto('/adm/dashboard');
  const section = page.getByRole('region', { name: 'Ofertas em destaque' });
  await section.getByRole('button', { name: 'Nova oferta' }).click();
  const dialog = page.getByRole('dialog', { name: 'Novo destaque' });
  await dialog.getByLabel('Imagem', { exact: true }).setInputFiles('public/imgs/banner-slide3.jpg');
  await expect(dialog.getByAltText('Prévia da imagem selecionada')).toBeVisible();
  await dialog
    .getByLabel('Descrição acessível da imagem')
    .fill('Oferta QA, descrição acessível da arte.');
  await dialog.getByLabel('Título (opcional)').fill('Oferta criada no painel');
  await dialog.getByRole('button', { name: 'Publicar', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('Defina início e término');
  await expect(dialog.getByLabel('Título (opcional)')).toHaveValue('Oferta criada no painel');
  await dialog.getByLabel('Início', { exact: true }).fill(date(-day));
  await dialog.getByLabel('Término', { exact: true }).fill(date(day));
  await dialog.getByRole('button', { name: 'Publicar', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(section.getByRole('status')).toContainText('Promoção salva');
  const row = section.getByRole('article').filter({ hasText: 'Oferta criada no painel' });
  await row.getByRole('button', { name: 'Editar' }).click();
  const editor = page.getByRole('dialog', { name: 'Editar destaque' });
  const input = editor.getByLabel('Título (opcional)');
  await input.fill('Oferta São João');
  await input.press('Home');
  await input.pressSequentially('Super ');
  await expect(input).toHaveValue('Super Oferta São João');
  await editor.getByRole('button', { name: 'Publicar', exact: true }).click();
  await expect(section.getByRole('heading', { name: 'Super Oferta São João' })).toBeVisible();
  await section
    .getByRole('article')
    .filter({ hasText: 'Super Oferta São João' })
    .getByRole('button', { name: 'Editar' })
    .click();
  await editor.getByLabel('Título (opcional)').fill('Alteração descartada');
  page.once('dialog', (dialog) => dialog.accept());
  await editor.getByRole('button', { name: 'Cancelar' }).click();
  await expect(section.getByRole('heading', { name: 'Super Oferta São João' })).toBeVisible();
  offer = (await (await admin.get('/api/adm/promocoes?kind=offer')).json()).items.find(
    (item: Promotion) => item.title === 'Super Oferta São João',
  );
});

test('ativação repetida, arquivo reversível e troca da imagem preservam integridade', async ({
  request,
}) => {
  for (const enabled of [false, true, false, true]) {
    await action(offer, 'toggle', { enabled: String(enabled) });
    expect(
      (await (await request.get('/api/promocoes')).json()).items.some(
        (item: Promotion) => item.id === offer.id,
      ),
    ).toBe(enabled);
  }
  await action(offer, 'archive');
  expect((await request.get(offer.imageUrl)).status()).toBe(404);
  const restored = await action(offer, 'restore');
  expect(restored.enabled).toBe(false);
  await action(offer, 'toggle', { enabled: 'true' });
  const replacement = await readFile('public/imgs/banner-slide2.jpg');
  const fields = {
    action: 'save',
    id: offer.id,
    kind: 'offer',
    title: offer.title,
    description: '',
    imageAlt: offer.imageAlt,
    ctaLabel: '',
    ctaUrl: '',
    publication: 'published',
    enabled: 'true',
    displayOrder: '0',
    startsAt: date(-day),
    endsAt: date(day),
  };
  const bad = await admin.post('/api/adm/promocoes', {
    multipart: {
      ...fields,
      image: { name: 'fake.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not an image') },
    },
  });
  expect(bad.status()).toBe(400);
  expect((await request.get(offer.imageUrl)).status()).toBe(200);
  const response = await admin.post('/api/adm/promocoes', {
    multipart: {
      ...fields,
      image: { name: 'new.jpg', mimeType: 'image/jpeg', buffer: replacement },
    },
  });
  expect(response.status()).toBe(200);
  const previous = offer.imageUrl;
  offer = (await response.json()).item;
  expect(offer.imageUrl).not.toBe(previous);
  expect((await request.get(previous)).status()).toBe(404);
  expect(await (await request.get(offer.imageUrl)).body()).toEqual(replacement);
});

test('carrossel com um e vários banners, teclado, ampliação e seis larguras sem overflow', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Próximo banner' })).toHaveCount(0);
  second = await create('banner', 'Segundo banner QA', { displayOrder: '1' });
  for (let index = 0; index < 4; index++) await create('offer', `Oferta adicional ${index}`);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const width of [360, 390, 430, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const hero = page.getByRole('region', { name: 'Promoções do Salina' });
    await expect(hero.getByAltText(second.imageAlt)).toBeVisible();
    await hero.getByRole('button', { name: 'Próximo banner' }).focus();
    await page.keyboard.press('Enter');
    await expect(hero.getByAltText(first.imageAlt)).toBeVisible();
    await page.keyboard.press('ArrowLeft');
    await expect(hero.getByAltText(second.imageAlt)).toBeVisible();
    await expect(hero.getByRole('button', { name: 'Mostrar banner 1' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    const track = page.locator('.promotion-offer-track');
    await track.focus();
    await page.keyboard.press('ArrowRight');
    expect(await track.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
    await page.getByRole('button', { name: 'Ofertas anteriores' }).click();
    const enlarge = page.getByRole('button', { name: /Ampliar oferta/ }).first();
    await enlarge.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Fechar', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(enlarge).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
    await page.screenshot({ path: `test-results/promotions-${width}.png`, fullPage: true });
  }
  expect(errors).toEqual([]);
});

test('página aberta publica na hora marcada e remove ao vencer mesmo se atualização falhar', async ({
  page,
  request,
}) => {
  const timed = await create('offer', 'Oferta de duração curta', {
    startsAt: date(day),
    endsAt: date(2 * day),
  });
  await setSchedule(timed, 3, 9);
  await page.goto('/');
  await expect(
    page.getByRole('button', { name: `Ampliar oferta: ${timed.title}`, exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: `Ampliar oferta: ${timed.title}`, exact: true }),
  ).toBeVisible({ timeout: 8000 });
  await page.route('**/api/promocoes', (route) => route.abort());
  await expect(
    page.getByRole('button', { name: `Ampliar oferta: ${timed.title}`, exact: true }),
  ).toHaveCount(0, { timeout: 12000 });
  expect((await request.get(timed.imageUrl)).status()).toBe(404);
  expect(
    (await (await request.get('/api/promocoes')).json()).items.some(
      (item: Promotion) => item.id === timed.id,
    ),
  ).toBe(false);
});

test('painel alterna, arquiva e restaura pela interface; formulário cabe nas seis larguras', async ({
  page,
}) => {
  await page.context().addCookies((await admin.storageState()).cookies);
  await page.goto('/adm/dashboard');
  const section = page.getByRole('region', { name: 'Ofertas em destaque' });
  const row = section
    .getByRole('article')
    .filter({ has: page.getByRole('heading', { name: offer.title, exact: true }) });
  for (const enabled of [false, true, false, true]) {
    await row.getByRole('button', { name: enabled ? 'Ativar' : 'Desativar', exact: true }).click();
    await expect(row.getByText(enabled ? 'Ativo' : 'Desativado', { exact: true })).toBeVisible();
  }
  await row.getByRole('button', { name: 'Arquivar', exact: true }).click();
  await expect(row).toHaveCount(0);
  await section.getByLabel('Arquivados', { exact: true }).check();
  await expect(row.getByText('Arquivado', { exact: true })).toBeVisible();
  await row.getByRole('button', { name: 'Restaurar', exact: true }).click();
  await expect(row).toHaveCount(0);
  await section.getByLabel('Arquivados', { exact: true }).uncheck();
  await expect(row.getByText('Desativado', { exact: true })).toBeVisible();
  await row.getByRole('button', { name: 'Ativar', exact: true }).click();
  await expect(row.getByText('Ativo', { exact: true })).toBeVisible();
  for (const width of [360, 390, 430, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await row.getByRole('button', { name: 'Editar', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Editar destaque' });
    await expect(dialog).toBeVisible();
    expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(
      true,
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
    await dialog.getByRole('button', { name: 'Publicar', exact: true }).scrollIntoViewIfNeeded();
    await expect(dialog.getByRole('button', { name: 'Publicar', exact: true })).toBeInViewport();
    await dialog.evaluate((element) => {
      element.scrollTop = 0;
    });
    await page.screenshot({ path: `test-results/promotion-editor-${width}.png` });
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  }
});

test('validade local não depende de uma requisição de atualização terminar', async ({ page }) => {
  const active = await create('offer', 'Expiração com rede pendente');
  const upcoming = await create('banner', 'Transição com rede pendente', {
    startsAt: date(day),
    endsAt: date(2 * day),
  });
  await setSchedule(active, -5, 6);
  await setSchedule(upcoming, 2, 8);
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/api/promocoes', async (route) => {
    await pending;
    await route.abort().catch(() => {});
  });
  try {
    await page.goto('/');
    await expect(
      page.getByRole('button', { name: `Ampliar oferta: ${active.title}`, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: `Ampliar oferta: ${active.title}`, exact: true }),
    ).toHaveCount(0, {
      timeout: 10000,
    });
  } finally {
    release();
  }
  await action(upcoming, 'archive');
});

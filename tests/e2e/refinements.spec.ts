import { test, expect, request as requestFactory, type APIRequestContext } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { toPromotionLocal } from '../../lib/promotions';
import type { CampanhaData } from '../../lib/campaign';

const origin = process.env.TEST_BASE_URL!;
let admin: APIRequestContext;
test.beforeAll(async () => {
  admin = await requestFactory.newContext({
    baseURL: origin,
    extraHTTPHeaders: { Origin: origin },
  });
  expect(
    (
      await admin.post('/api/adm/login', {
        data: { username: 'Administrador QA', password: process.env.TEST_ADMIN_PASSWORD },
      })
    ).ok(),
  ).toBe(true);
});
test.afterAll(async () => {
  await admin?.dispose();
});

test('campanha: rascunho, publicação, detalhes, regulamento, agendamento e remoção', async ({
  page,
  request,
}) => {
  await page.context().addCookies((await admin.storageState()).cookies);
  await page.goto('/adm/dashboard');
  const section = page.getByRole('region', { name: 'Campanhas', exact: true });
  await section.getByRole('button', { name: 'Nova campanha', exact: true }).click();
  let editor = page.getByRole('dialog', { name: 'Nova campanha', exact: true });
  await editor.getByLabel('Título da campanha', { exact: true }).fill('Campanha São João QA');
  await editor.getByLabel('Imagem', { exact: true }).setInputFiles('public/imgs/banner-slide3.jpg');
  await editor
    .getByLabel('Detalhes da campanha')
    .fill('Confira as condições nas lojas participantes.');
  await editor.getByLabel('Regulamento (opcional)').setInputFiles('public/jornal-semanal.pdf');
  await editor.getByRole('button', { name: 'Salvar como rascunho' }).click();
  await expect(editor).toHaveCount(0);
  const getItem = async () =>
    ((await (await admin.get('/api/adm/campanha')).json()) as CampanhaData).campanhas.find(
      (item) => item.titulo === 'Campanha São João QA',
    )!;
  const draft = await getItem();
  expect(draft.publication).toBe('draft');
  expect((await request.get(draft.imagem)).status()).toBe(404);
  const regulation = `/api/campanha/${draft.id}/regulamento`;
  expect((await request.get(regulation)).status()).toBe(404);
  expect((await admin.get(regulation)).status()).toBe(200);
  const card = section.getByRole('article').filter({ hasText: draft.titulo });
  await card.getByRole('button', { name: 'Editar', exact: true }).click();
  editor = page.getByRole('dialog', { name: 'Editar campanha', exact: true });
  await editor.getByLabel('Título da campanha', { exact: true }).press('End');
  await editor.getByRole('button', { name: 'Publicar', exact: true }).click();
  await expect(editor).toHaveCount(0);
  expect((await getItem()).publication).toBe('published');
  expect((await request.get(draft.imagem)).status()).toBe(200);
  const pdf = await readFile('public/jornal-semanal.pdf');
  expect(await (await request.get(regulation)).body()).toEqual(pdf);
  expect((await request.get(regulation, { headers: { Range: 'bytes=0-7' } })).status()).toBe(206);
  const visitor = await page
    .context()
    .browser()!
    .newPage({ viewport: { width: 390, height: 844 }, baseURL: origin });
  await visitor.emulateMedia({ reducedMotion: 'reduce' });
  await visitor.goto('/campanha');
  const carousel = visitor.getByRole('region', { name: 'Campanhas do Salina' });
  await carousel
    .getByRole('button', { name: /Ver campanha:/ })
    .first()
    .click();
  await visitor.keyboard.press('ArrowRight');
  await expect(visitor.locator('.promotion-hero .promotion-dot').first()).toHaveAttribute(
    'aria-current',
    'true',
  );
  await expect(visitor.getByRole('dialog')).toBeVisible();
  await visitor.keyboard.press('Escape');

  await visitor
    .getByRole('button', { name: `Ver campanha: ${draft.titulo}`, exact: true })
    .last()
    .click();
  const detail = visitor.getByRole('dialog', { name: draft.titulo });
  await expect(detail.getByText('Confira as condições nas lojas participantes.')).toBeVisible();
  await expect(detail.getByRole('link', { name: 'Ler regulamento' })).toHaveAttribute(
    'href',
    regulation,
  );
  await visitor.keyboard.press('Escape');
  await expect(detail).not.toBeVisible();
  await visitor.close();
  for (const hidden of [true, false, true, false]) {
    expect(
      (
        await admin.post('/api/adm/campanha', {
          multipart: { action: 'update-item', itemId: draft.id, hidden: String(hidden) },
        })
      ).ok(),
    ).toBe(true);
    expect((await request.get(regulation)).status()).toBe(hidden ? 404 : 200);
    expect((await request.get(draft.imagem)).status()).toBe(hidden ? 404 : 200);
  }
  const future = toPromotionLocal(new Date(Date.now() + 86400000).toISOString());
  expect(
    (
      await admin.post('/api/adm/campanha', {
        multipart: { action: 'update-item', itemId: draft.id, startsAt: future },
      })
    ).ok(),
  ).toBe(true);
  expect((await request.get(regulation)).status()).toBe(404);
  expect((await request.get(draft.imagem)).status()).toBe(404);
  expect(
    (
      await admin.post('/api/adm/campanha', {
        multipart: { action: 'update-item', itemId: draft.id, endsAt: '2020-01-01T00:00' },
      })
    ).status(),
  ).toBe(400);
  expect((await getItem()).endsAt).toBeNull();
  expect(
    (
      await admin.post('/api/adm/campanha', {
        multipart: {
          action: 'update-item',
          itemId: draft.id,
          startsAt: '',
          removeRegulation: 'true',
        },
      })
    ).ok(),
  ).toBe(true);
  expect((await request.get(regulation)).status()).toBe(404);
  expect((await getItem()).regulationKey).toBeNull();
});

test('tema do sistema, preferência persistida, navegação e contraste das superfícies', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Ativar tema claro' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Ativar tema escuro' }).click();
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const path of ['/', '/campanha', '/jornal', '/ofertas', '/adm']) {
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      ).toBe(true);
      await page.screenshot({
        path: `test-results/theme-dark-${path.replaceAll('/', '') || 'home'}-${width}.png`,
        fullPage: true,
      });
    }
  }
});

test('jornal em galeria: todas as páginas, ampliação, limites e foco restaurado', async ({
  page,
}) => {
  const pdf = await readFile('public/jornal-semanal.pdf');
  await page.route('**/api/jornal/atual', (route) =>
    route.fulfill({
      json: {
        edition: {
          id: 'qa',
          title: 'Jornal da semana',
          publicationDate: '2026-09-22',
          pdfUrl: '/api/jornal/qa/pdf',
        },
      },
    }),
  );
  await page.route('**/api/jornal/qa/pdf', (route) =>
    route.fulfill({ contentType: 'application/pdf', body: pdf }),
  );
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/jornal');
    const first = page.getByRole('button', { name: 'Ampliar página 1', exact: true });
    await expect(page.getByRole('button', { name: 'Ampliar página 2', exact: true })).toBeVisible();
    await first.click();
    const dialog = page.getByRole('dialog', { name: 'Leitura do jornal' });
    await expect(dialog.getByRole('button', { name: 'Página anterior' })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Próxima página' }).click();
    await expect(dialog.getByText('Página 2 de 2')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Próxima página' })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Ampliar', exact: true }).click();
    await expect(dialog.locator('canvas')).toBeVisible();
    await expect
      .poll(() =>
        dialog.locator('canvas').evaluate((canvas) => canvas.getBoundingClientRect().width),
      )
      .toBeGreaterThan(width < 1100 ? width : 1100);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
    await page.screenshot({ path: `test-results/journal-reading-${width}.png` });
    await dialog.getByRole('button', { name: 'Ajustar' }).click();
    await page.keyboard.press('Escape');
    await expect(first).toBeFocused();
  }
});

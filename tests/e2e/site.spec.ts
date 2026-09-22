import { test, expect, request as requestFactory, type APIRequestContext } from '@playwright/test';
import { readFile, readdir } from 'node:fs/promises';
import { LINKS } from '../../lib/links';

test.describe.configure({ mode: 'serial' });
let admin: APIRequestContext;
let pdf: Buffer;
const origin = process.env.TEST_BASE_URL!;

async function waitForPaintedPdf(page: import('@playwright/test').Page) {
  await expect
    .poll(() =>
      page
        .locator('canvas:visible')
        .first()
        .evaluate((canvas: HTMLCanvasElement) => {
          const context = canvas.getContext('2d');
          if (!context || !canvas.width || !canvas.height) return 0;
          const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
          let colored = 0;
          for (let i = 0; i < pixels.length; i += 4000) {
            if (
              pixels[i + 3] > 0 &&
              (pixels[i] < 220 || pixels[i + 1] < 220 || pixels[i + 2] < 220)
            )
              colored++;
          }
          return colored;
        }),
    )
    .toBeGreaterThan(20);
}

async function upload(published = true, title = 'Jornal QA') {
  return admin.post('/api/adm/upload-pdf', {
    multipart: {
      pdf: { name: 'jornal.pdf', mimeType: 'application/pdf', buffer: pdf },
      title,
      publicationDate: '2026-09-12',
      published: String(published),
    },
  });
}

test.beforeAll(async () => {
  pdf = await readFile('public/jornal-semanal.pdf');
  admin = await requestFactory.newContext({
    baseURL: origin,
    extraHTTPHeaders: { Origin: origin },
  });
  const login = await admin.post('/api/adm/login', {
    data: { username: 'Administrador QA', password: process.env.TEST_ADMIN_PASSWORD },
  });
  expect(login.status()).toBe(200);
});
test.afterAll(async () => {
  await admin?.dispose();
});

test('saúde, acesso administrativo, CSRF e limite de tentativas', async ({ request }) => {
  expect((await request.get('/api/health')).status()).toBe(200);
  expect((await request.get('/api/health?ready=1')).status()).toBe(200);
  const dashboard = await request.get('/adm/dashboard', { maxRedirects: 0 });
  expect(dashboard.status()).toBe(307);
  expect(dashboard.headers().location).toContain('/adm');
  for (const endpoint of ['/api/adm/jornal', '/api/adm/campanha'])
    expect((await request.get(endpoint)).status()).toBe(401);
  expect((await request.post('/api/adm/upload-pdf')).status()).toBe(401);
  expect(
    (
      await admin.post('/api/adm/upload-pdf', { headers: { Origin: 'https://foreign.example' } })
    ).status(),
  ).toBe(403);
  expect((await admin.patch('/api/adm/jornal/invalid', { data: {} })).status()).toBe(400);
  expect(
    (
      await request.post('/api/adm/login', {
        headers: { Origin: origin },
        data: { username: 'Administrador QA', password: 'incorreta' },
      })
    ).status(),
  ).toBe(401);
  for (let i = 0; i < 11; i++) {
    const response = await request.post('/api/adm/login', {
      headers: { Origin: origin },
      data: { username: 'Inexistente', password: 'incorreta' },
    });
    expect(response.status()).toBe(i < 10 ? 401 : 429);
  }
  const cookies = (await admin.storageState()).cookies;
  const session = cookies.find((cookie) => cookie.name === 'adm_token')!;
  expect(session.httpOnly).toBe(true);
  expect(session.secure).toBe(false);
  expect(session.sameSite).toBe('Strict');
});

test('login visual seleciona usuário e autentica sem expor a senha', async ({ page }) => {
  await page.goto('/adm');
  await page.getByRole('button', { name: /Administrador QA/ }).click();
  await page.getByLabel('Senha', { exact: true }).fill(process.env.TEST_ADMIN_PASSWORD!);
  await page.getByRole('button', { name: /Entrar/ }).click();
  await expect(page).toHaveURL(/\/adm\/dashboard$/);
  await expect(page.getByRole('heading', { name: 'Atualizar PDF de Ofertas' })).toBeVisible();
});

test('jornal ausente e ciclo real de upload, edição, publicação concorrente e exclusão', async ({
  page,
  request,
}) => {
  await page.goto('/ofertas');
  await expect(page.getByText('Nenhum jornal publicado no momento.')).toBeVisible();
  expect((await request.get('/api/jornal/atual/pdf')).status()).toBe(404);
  const invalid = await admin.post('/api/adm/upload-pdf', {
    multipart: {
      pdf: { name: 'falso.pdf', mimeType: 'application/pdf', buffer: Buffer.from('html') },
      title: 'Inválido',
      publicationDate: '2026-09-12',
      published: 'true',
    },
  });
  expect(invalid.status()).toBe(400);
  const firstResponse = await upload();
  expect(firstResponse.status()).toBe(201);
  const first = (await firstResponse.json()).edition;
  const fileResponse = await request.get(first.pdfUrl);
  expect(fileResponse.headers()['content-type']).toBe('application/pdf');
  expect(await fileResponse.body()).toEqual(pdf);
  const partial = await request.get(first.pdfUrl, { headers: { Range: 'bytes=0-7' } });
  expect(partial.status()).toBe(206);
  expect(await partial.body()).toEqual(pdf.subarray(0, 8));
  expect(
    (await request.get(first.pdfUrl, { headers: { Range: `bytes=${pdf.length + 5}-` } })).status(),
  ).toBe(416);
  expect((await request.head(first.pdfUrl)).headers()['content-length']).toBe(String(pdf.length));
  expect(await (await request.get('/jornal-semanal.pdf')).body()).toEqual(pdf);
  const draft = (await (await upload(false, 'Segunda edição')).json()).edition;
  expect((await request.get(draft.pdfUrl)).status()).toBe(404);
  expect((await admin.get(draft.pdfUrl)).status()).toBe(200);
  const patch = (edition: typeof first, published: boolean, title = edition.title) =>
    admin.patch(`/api/adm/jornal/${edition.id}`, {
      data: { title, publicationDate: edition.publicationDate, published },
    });
  expect((await patch(draft, true, 'Edição São João atualizada')).status()).toBe(200);
  expect((await request.get(first.pdfUrl)).status()).toBe(404);
  const parallel = await Promise.all([patch(first, true), patch(draft, true)]);
  expect(parallel.map((response) => response.status())).toEqual([200, 200]);
  let list = await (await admin.get('/api/adm/jornal')).json();
  expect(list.editions.filter((edition: typeof first) => edition.published)).toHaveLength(1);
  expect((await admin.delete(`/api/adm/jornal/${list.current.id}`)).status()).toBe(409);
  await patch(first, true);
  const count = (await readdir(process.env.UPLOAD_DIR!)).length;
  expect((await admin.delete(`/api/adm/jornal/${draft.id}`)).status()).toBe(200);
  expect((await readdir(process.env.UPLOAD_DIR!)).length).toBe(count - 1);
  expect((await admin.get(draft.pdfUrl)).status()).toBe(404);
  expect(
    (
      await admin.patch(`/api/adm/jornal/${first.id}`, {
        data: { title: 'Inválido', publicationDate: '2026-02-30', published: true },
      })
    ).status(),
  ).toBe(400);
  list = await (await admin.get('/api/adm/jornal')).json();
  expect(list.current.id).toBe(first.id);
});

test('menu Mais abre ao clicar após hover; Acessos funciona por teclado e fecha corretamente', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/ofertas');
  const more = page.getByRole('button', { name: 'Mais', exact: true });
  await more.hover();
  await more.click();
  await expect(more).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('link', { name: 'Trabalhe Conosco', exact: true })).toBeVisible();
  await more.click();
  await expect(more).toHaveAttribute('aria-expanded', 'false');
  const access = page.getByRole('button', { name: 'Acessos', exact: true });
  await access.focus();
  await page.keyboard.press('ArrowDown');
  const cesta = page.getByRole('link', { name: 'Convênios - CestaWeb' });
  await expect(cesta).toBeFocused();
  await expect(cesta).toHaveAttribute('href', LINKS.convenioCestaWeb);
  await expect(cesta).toHaveAttribute('target', '_blank');
  await expect(cesta).toHaveAttribute('rel', 'noopener noreferrer');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Fornecedor - Cotação' })).toBeFocused();
  await expect(page.getByRole('link', { name: 'Fornecedor - Cotação' })).toHaveAttribute(
    'href',
    LINKS.fornecedoresCotacao,
  );
  await page.keyboard.press('Escape');
  await expect(access).toBeFocused();
  await expect(access).toHaveAttribute('aria-expanded', 'false');
  await access.click();
  await page.getByRole('heading', { name: 'Ofertas Salina' }).click();
  await expect(access).toHaveAttribute('aria-expanded', 'false');
});

test('PDF, botões e menu em desktop, tablet, celular e após resize', async ({ browser }) => {
  for (const width of [1440, 1280, 1024, 768, 390, 360]) {
    const context = await browser.newContext({
      viewport: { width, height: 1000 },
      hasTouch: width < 768,
      isMobile: width < 768,
      baseURL: origin,
    });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/ofertas');
    await expect(page.locator('canvas:visible').first()).toBeVisible();
    await waitForPaintedPdf(page);
    await expect(page.getByRole('link', { name: 'Receber no WhatsApp' })).toHaveCSS(
      'text-align',
      'center',
    );
    await expect(page.getByRole('link', { name: 'Abrir jornal' })).toHaveCSS(
      'text-align',
      'center',
    );
    await expect(page.getByRole('link', { name: 'Receber no WhatsApp' })).toHaveAttribute(
      'href',
      LINKS.whatsappOfertas,
    );
    await page.getByRole('button', { name: 'Ampliar página 1', exact: true }).click();
    await expect(page.getByText('Página 1 de 2')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Página anterior' })).toBeDisabled();
    const container = page.getByLabel('Página ampliada', { exact: true });
    await expect
      .poll(() => container.evaluate((element) => element.scrollWidth - element.clientWidth))
      .toBeLessThanOrEqual(2);
    await page.getByRole('button', { name: 'Próxima página' }).click();
    await expect(page.getByText('Página 2 de 2')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Próxima página' })).toBeDisabled();
    await page.getByRole('button', { name: 'Página anterior' }).click();
    await expect(page.getByText('Página 1 de 2')).toBeVisible();
    await page.getByRole('button', { name: 'Ampliar', exact: true }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
    await page.getByRole('button', { name: 'Ajustar', exact: true }).click();
    await waitForPaintedPdf(page);
    await page.getByRole('button', { name: 'Fechar', exact: true }).click();
    if (width < 1280) await page.getByRole('button', { name: 'Abrir menu' }).click();
    await page.getByRole('button', { name: 'Acessos', exact: true }).click();
    await expect(page.getByRole('link', { name: 'Convênios - CestaWeb' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Fornecedor - Cotação' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
    await page.screenshot({ path: `test-results/ofertas-acessos-${width}.png` });
    await page.setViewportSize({ width: width < 1280 ? 1440 : 390, height: 1000 });
    if (width < 1280)
      await expect(page.getByRole('button', { name: 'Acessos', exact: true })).toHaveAttribute(
        'aria-expanded',
        'false',
      );
    else
      await expect(page.getByRole('button', { name: 'Abrir menu' })).toHaveAttribute(
        'aria-expanded',
        'false',
      );
    await page.getByRole('link', { name: 'Abrir jornal' }).click();
    await expect(page).toHaveURL(/\/jornal$/);
    await expect(page.locator('canvas:visible').first()).toBeVisible();
    await waitForPaintedPdf(page);
    await expect(page.getByRole('button', { name: 'Ampliar página 2', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
    expect(errors).toEqual([]);
    await context.close();
  }
});

test('PDF corrompido e backend indisponível exibem erro sem quebrar a página', async ({ page }) => {
  await page.route('**/api/jornal/*/pdf', (route) =>
    route.fulfill({ contentType: 'application/pdf', body: 'invalid pdf' }),
  );
  await page.goto('/ofertas');
  await expect(
    page.getByText('Não foi possível carregar o jornal. Tente novamente mais tarde.'),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'Receber no WhatsApp' })).toBeVisible();
  await page.unroute('**/api/jornal/*/pdf');
  await page.route('**/api/jornal/atual', (route) =>
    route.fulfill({ status: 503, json: { error: 'indisponível' } }),
  );
  await page.reload();
  await expect(
    page.getByText('Não foi possível consultar o jornal. Tente novamente mais tarde.'),
  ).toBeVisible();
});

test('painel publica PDF e switch oculta/restaura menu e as duas URLs repetidamente', async ({
  page,
  browser,
  request,
}) => {
  await page.context().addCookies((await admin.storageState()).cookies);
  await page.goto('/adm/dashboard');
  await expect(page.getByRole('heading', { name: 'Atualizar PDF de Ofertas' })).toBeVisible();
  await page.getByLabel('Título da edição').fill('Jornal publicado pelo painel');
  await page.getByLabel('Data de publicação').fill('2026-09-12');
  await page
    .locator('input[accept="application/pdf"]')
    .first()
    .setInputFiles('public/jornal-semanal.pdf');
  await page.getByRole('button', { name: 'Publicar PDF', exact: true }).click();
  await expect(page.getByText('Jornal publicado com sucesso!')).toBeVisible();
  await expect
    .poll(async () => (await (await request.get('/api/jornal/atual')).json()).edition.title)
    .toBe('Jornal publicado pelo painel');
  const visitor = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const toggle = page.getByRole('switch', { name: 'Ocultar campanhas do site' });
  for (const hidden of [true, false, true, false]) {
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', String(hidden));
    await visitor.goto(`${origin}/ofertas`);
    if (hidden)
      await expect(visitor.getByRole('link', { name: 'Campanha', exact: true })).toHaveCount(0);
    else await expect(visitor.getByRole('link', { name: 'Campanha', exact: true })).toBeVisible();
    expect((await request.get('/campanha')).status()).toBe(hidden ? 404 : 200);
    const alias = await request.get('/campanhas', { maxRedirects: 0 });
    expect(alias.status()).toBe(hidden ? 404 : 307);
    if (hidden) {
      await visitor.goto(`${origin}/campanha`);
      await expect(visitor.getByRole('heading', { name: 'Confira Nossa Campanha' })).toHaveCount(0);
    }
    await visitor.setViewportSize({ width: 390, height: 844 });
    await visitor.goto(`${origin}/ofertas`);
    await visitor.getByRole('button', { name: 'Abrir menu' }).click();
    if (hidden)
      await expect(visitor.getByRole('link', { name: 'Campanha', exact: true })).toHaveCount(0);
    else await expect(visitor.getByRole('link', { name: 'Campanha', exact: true })).toBeVisible();
    await visitor.setViewportSize({ width: 1440, height: 1000 });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: 'test-results/admin-mobile.png', fullPage: true });
  await visitor.close();
});

test('campanhas mantêm CRUD, visibilidade individual, metadados e imagens persistentes', async ({
  request,
  page,
}) => {
  const image = await readFile('public/imgs/banner-slide3.jpg');
  const created = await admin.post('/api/adm/campanha', {
    multipart: {
      action: 'create-item',
      itemTitulo: 'Campanha de teste',
      publication: 'published',
      imagem: { name: 'campanha.jpg', mimeType: 'image/jpeg', buffer: image },
    },
  });
  expect(created.status()).toBe(200);
  const item = (await created.json()).data.campanhas.at(-1);
  expect(item.imagem).toMatch(/^\/api\/media\//);
  expect(await (await request.get(item.imagem)).body()).toEqual(image);
  for (const hidden of [true, false]) {
    expect(
      (
        await admin.post('/api/adm/campanha', {
          multipart: {
            action: 'update-item',
            itemId: item.id,
            hidden: String(hidden),
            itemTitulo: 'Campanha São João',
          },
        })
      ).status(),
    ).toBe(200);
    await page.goto('/campanha');
    if (hidden)
      await expect(
        page.getByRole('heading', { name: 'Campanha São João', exact: true }),
      ).toHaveCount(0);
    else
      await expect(
        page.getByRole('heading', { name: 'Campanha São João', exact: true }),
      ).toBeVisible();
  }
  expect(
    (
      await admin.post('/api/adm/campanha', {
        multipart: { action: 'delete-item', itemId: item.id },
      })
    ).status(),
  ).toBe(200);
  const saved = await (await admin.get('/api/adm/campanha')).json();
  expect(saved.campanhas.find((entry: { id: string }) => entry.id === item.id).hidden).toBe(true);
  expect(
    (await admin.post('/api/adm/campanha', { multipart: { action: 'unknown' } })).status(),
  ).toBe(400);
});

test('rotas principais carregam, assets existem e logout remove acesso', async ({
  page,
  request,
}) => {
  for (const path of [
    '/',
    '/ofertas',
    '/jornal',
    '/campanha',
    '/historia',
    '/lojas',
    '/sac',
    '/trabalhe-conosco',
    '/privacidade',
    '/adm',
  ]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
  }
  expect((await request.get('/imgs/logo%20ideal.png')).status()).toBe(200);
  expect((await request.get('/pdfjs/5.4.296/pdf.worker.min.mjs')).status()).toBe(200);
  expect((await admin.post('/api/adm/logout')).status()).toBe(200);
  expect((await admin.get('/api/adm/jornal')).status()).toBe(401);
});

test('SAC preserva valores após falha de rede e limpa após sucesso sem enviar e-mail real', async ({
  page,
}) => {
  await page.goto('/sac');
  await page.getByPlaceholder('Nome', { exact: true }).fill('Teste QA');
  await page.getByPlaceholder('E-mail', { exact: true }).fill('qa@example.invalid');
  await page.getByPlaceholder('Mensagem', { exact: true }).fill('Mensagem de teste local.');
  await page.route('**/api/sac', (route) => route.abort());
  await page.getByRole('button', { name: /Enviar/ }).click();
  await expect(page.getByText('Erro de conexão. Seus dados foram mantidos.')).toBeVisible();
  await expect(page.getByPlaceholder('Nome', { exact: true })).toHaveValue('Teste QA');
  await page.unroute('**/api/sac');
  await page.route('**/api/sac', (route) => route.fulfill({ json: { ok: true } }));
  await page.getByRole('button', { name: /Enviar/ }).click();
  await expect(page.getByText('Mensagem enviada com sucesso!')).toBeVisible();
  await expect(page.getByPlaceholder('Nome', { exact: true })).toHaveValue('');
});

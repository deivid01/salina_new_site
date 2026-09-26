import { test, expect, request as requestFactory, type APIRequestContext } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { toPromotionLocal } from '../../lib/promotions';

let admin: APIRequestContext;
const origin = process.env.TEST_BASE_URL!;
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
    ).status(),
  ).toBe(200);
});
test.afterAll(async () => {
  await admin?.dispose();
});

// Every mutation and public request below runs against the same production process/build.
test('jornal A → B: HTML e navegador atualizam sem rebuild ou reinício', async ({
  page,
  request,
}) => {
  const ids: string[] = [];
  const pdf = await readFile('public/jornal-semanal.pdf');
  const upload = async (title: string, published: boolean) => {
    const response = await admin.post('/api/adm/upload-pdf', {
      multipart: {
        title,
        published: String(published),
        publicationDate: '2026-09-25',
        pdf: { name: 'jornal.pdf', mimeType: 'application/pdf', buffer: pdf },
      },
    });
    expect(response.status()).toBe(201);
    const edition = (await response.json()).edition;
    ids.push(edition.id);
    return edition.id as string;
  };
  const update = async (id: string, title: string, published: boolean) => {
    expect(
      (
        await admin.patch(`/api/adm/jornal/${id}`, {
          data: { title, published, publicationDate: '2026-09-25' },
        })
      ).status(),
    ).toBe(200);
  };
  const verify = async (title: string, absent?: string) => {
    const api = await request.get('/api/jornal/atual');
    expect(api.headers()['cache-control']).toBe('no-store');
    expect((await api.json()).edition?.title ?? null).toBe(title || null);
    for (const route of ['/jornal', '/ofertas']) {
      const response = await request.get(route);
      const html = await response.text();
      expect(response.headers()['cache-control']).toContain('no-store');
      expect(response.headers()['x-nextjs-prerender']).toBeUndefined();
      if (title) expect(html).toContain(title);
      if (absent) expect(html).not.toContain(absent);
      await page.goto(route);
      if (title)
        await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
      else await expect(page.getByText('Nenhum jornal publicado no momento.')).toBeVisible();
      if (absent)
        await expect(page.getByRole('heading', { name: absent, exact: true })).toHaveCount(0);
    }
  };
  try {
    await upload('Jornal frescor A', true);
    await verify('Jornal frescor A');
    const second = await upload('Jornal frescor B', false);
    await verify('Jornal frescor A', 'Jornal frescor B');
    await update(second, 'Jornal frescor B', true);
    await verify('Jornal frescor B', 'Jornal frescor A');
    await update(second, 'Jornal frescor B editado', true);
    await verify('Jornal frescor B editado');
    await update(second, 'Jornal frescor B editado', false);
    await verify('', 'Jornal frescor B editado');
  } finally {
    for (const id of ids) {
      await update(id, 'Jornal de teste encerrado', false);
      expect((await admin.delete(`/api/adm/jornal/${id}`)).status()).toBe(200);
    }
  }
});

test('oferta A → B: publicação, edição, rascunho, ativação e arquivo atualizam a homepage', async ({
  page,
  request,
}) => {
  const ids: string[] = [];
  const fields = {
    action: 'save',
    kind: 'offer',
    description: '',
    imageAlt: 'Oferta de teste local',
    ctaLabel: '',
    ctaUrl: '',
    enabled: 'true',
    displayOrder: '0',
    startsAt: toPromotionLocal(new Date(Date.now() - 86400000).toISOString()),
    endsAt: toPromotionLocal(new Date(Date.now() + 86400000).toISOString()),
  };
  const save = async (title: string, publication = 'published', id?: string) => {
    const response = await admin.post('/api/adm/promocoes', {
      multipart: {
        ...fields,
        title,
        publication,
        ...(id
          ? { id }
          : {
              image: {
                name: 'oferta.jpg',
                mimeType: 'image/jpeg',
                buffer: await readFile('public/imgs/banner-slide3.jpg'),
              },
            }),
      },
    });
    expect(response.status()).toBe(200);
    const item = (await response.json()).item;
    if (!id) ids.push(item.id);
    return item.id as string;
  };
  const action = async (id: string, action: string, enabled = 'false') => {
    expect(
      (await admin.post('/api/adm/promocoes', { multipart: { id, action, enabled } })).status(),
    ).toBe(200);
  };
  const verify = async (present: string[], absent: string[]) => {
    const feed = await request.get('/api/promocoes');
    expect(feed.headers()['cache-control']).toBe('no-store');
    const data = await feed.json();
    const next = await (await request.get('/api/promocoes')).json();
    expect(next.serverTime).not.toBe(data.serverTime);
    const response = await request.get('/');
    expect(response.headers()['cache-control']).toContain('no-store');
    const html = await response.text();
    await page.goto('/');
    for (const title of present) {
      expect(data.items.map((item: { title: string }) => item.title)).toContain(title);
      expect(html).toContain(title);
      await expect(
        page.getByRole('button', { name: `Ampliar oferta: ${title}`, exact: true }),
      ).toBeVisible();
    }
    for (const title of absent) {
      expect(data.items.map((item: { title: string }) => item.title)).not.toContain(title);
      expect(html).not.toContain(title);
      await expect(
        page.getByRole('button', { name: `Ampliar oferta: ${title}`, exact: true }),
      ).toHaveCount(0);
    }
  };
  try {
    const first = await save('Oferta frescor A', 'draft');
    await verify([], ['Oferta frescor A']);
    await save('Oferta frescor A', 'published', first);
    await verify(['Oferta frescor A'], []);
    await action(first, 'toggle');
    await verify([], ['Oferta frescor A']);
    await action(first, 'toggle', 'true');
    await verify(['Oferta frescor A'], []);
    await save('Oferta frescor editada', 'published', first);
    await verify(['Oferta frescor editada'], ['Oferta frescor A']);
    await save('Oferta frescor editada', 'draft', first);
    await verify([], ['Oferta frescor editada']);
    await save('Oferta frescor editada', 'published', first);
    await action(first, 'archive');
    await save('Oferta frescor B');
    await verify(['Oferta frescor B'], ['Oferta frescor editada']);
    await action(first, 'restore');
    await verify(['Oferta frescor B'], ['Oferta frescor editada']);
  } finally {
    for (const id of ids) await action(id, 'archive');
  }
});

test('campanha: HTML acompanha publicação, edição e remoção no mesmo processo', async ({
  page,
  request,
}) => {
  let id: string | undefined;
  const mutate = async (multipart: Record<string, string>) => {
    const response = await admin.post('/api/adm/campanha', { multipart });
    expect(response.status()).toBe(200);
  };
  const verify = async (title: string, visible: boolean) => {
    const response = await request.get('/campanha');
    expect(response.headers()['cache-control']).toContain('no-store');
    expect((await response.text()).includes(title)).toBe(visible);
    await page.goto('/campanha');
    const headings = page.getByRole('heading', { name: title, exact: true });
    if (visible) await expect(headings.first()).toBeVisible();
    else await expect(headings).toHaveCount(0);
  };
  try {
    const response = await admin.post('/api/adm/campanha', {
      multipart: {
        action: 'create-item',
        itemTitulo: 'Campanha frescor A',
        publication: 'draft',
        imagem: {
          name: 'campanha.jpg',
          mimeType: 'image/jpeg',
          buffer: await readFile('public/imgs/banner-slide3.jpg'),
        },
      },
    });
    expect(response.status()).toBe(200);
    id = (await response.json()).data.campanhas.at(-1).id;
    await verify('Campanha frescor A', false);
    await mutate({ action: 'update-item', itemId: id!, publication: 'published' });
    await verify('Campanha frescor A', true);
    await mutate({ action: 'update-item', itemId: id!, itemTitulo: 'Campanha frescor B' });
    await verify('Campanha frescor A', false);
    await verify('Campanha frescor B', true);
    await mutate({ action: 'delete-item', itemId: id! });
    await verify('Campanha frescor B', false);
    const status = await request.get('/api/campanha/status');
    expect(status.headers()['cache-control']).toBe('no-store');
  } finally {
    if (id) await mutate({ action: 'delete-item', itemId: id });
  }
});

test('badge privado, homologação sem indexação e assets imutáveis com cache', async ({
  page,
  request,
}) => {
  await page.context().addCookies((await admin.storageState()).cookies);
  await page.goto('/adm/dashboard');
  const badge = page.getByLabel('Ambiente: HOMOLOGAÇÃO', { exact: true });
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(badge).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
    await page.screenshot({ path: `test-results/admin-environment-${width}.png` });
  }
  for (const route of ['/', '/ofertas', '/jornal', '/campanha', '/privacidade']) {
    const response = await request.get(route);
    expect(response.headers()['x-robots-tag']).toBe('noindex, nofollow');
    expect(await response.text()).not.toContain('Ambiente: HOMOLOGAÇÃO');
  }
  const html = await (await request.get('/')).text();
  const asset = html.match(/src="([^" ]*\/_next\/static\/[^" ]+\.js)"/);
  expect(asset).not.toBeNull();
  const response = await request.get(asset![1]);
  expect(response.status()).toBe(200);
  expect(response.headers()['cache-control']).toContain('immutable');
  expect(response.headers()['cache-control']).toContain('max-age=31536000');
});

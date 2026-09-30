import { test, expect } from '@playwright/test';

const stores = [
  ['1', 'Loja 1 - Jardim América - Ibitinga'],
  ['4', 'Loja 4 - Perimetral - Ibitinga'],
  ['3', 'Loja 3 - Boracéia'],
  ['5', 'Loja 5 - Borborema'],
  ['7', 'Loja 7 - Centenário - Ibitinga'],
];
const label = 'Selecione para qual unidade deseja enviar seu currículo';

test('API em execução rejeita unidade manipulada e origem externa', async ({
  request,
  baseURL,
}) => {
  const multipart = {
    nome: 'João Silva',
    email: 'qa@example.invalid',
    loja: 'rh7@salina.com.br',
    sobre: 'Candidatura de teste local.',
    to: 'override@example.invalid',
  };
  const invalid = await request.post('/api/trabalhe-conosco', {
    headers: { Origin: baseURL! },
    multipart,
  });
  expect(invalid.status()).toBe(400);
  expect(await invalid.json()).toEqual({
    error: 'Selecione uma unidade válida.',
    code: 'INVALID_STORE',
  });
  const crossOrigin = await request.post('/api/trabalhe-conosco', {
    headers: { Origin: 'https://external.example.invalid' },
    multipart,
  });
  expect(crossOrigin.status()).toBe(403);
});

test('seleção obrigatória e acessível envia somente ID da unidade e mantém os campos e anexo', async ({
  page,
}) => {
  await page.goto('/trabalhe-conosco');
  const store = page.getByRole('combobox', { name: label });
  await expect(store.locator('option')).toHaveText([
    'Selecione uma unidade',
    ...stores.map(([, name]) => name),
  ]);
  await expect(store).toHaveValue('');
  await page.getByPlaceholder('Nome completo').fill('João Silva');
  await page.locator('[name=nascimento]').fill('2000-01-01');
  await page.getByPlaceholder('E-mail', { exact: true }).fill('qa@example.invalid');
  await page.getByPlaceholder('Telefone').fill('16999999999');
  await page.getByPlaceholder('CEP').fill('14940000');
  await page.getByPlaceholder('Setor desejado').fill('Caixa');
  await page.getByPlaceholder('Grau de escolaridade').fill('Ensino médio');
  await page.getByPlaceholder('Conte-nos sobre você').fill('Candidatura de teste local.');
  await page.getByText('Aceite dos termos', { exact: true }).click();
  await page.getByText('Autorização de uso de dados', { exact: true }).click();
  for (const checkbox of ['Primeiro emprego?', 'PCD?']) {
    const control = page.getByRole('checkbox', { name: checkbox, exact: true });
    for (const checked of [true, false, true, false, true]) {
      await control.setChecked(checked);
      await expect(control).toBeChecked({ checked });
    }
  }
  await page.locator('[name=curriculo]').setInputFiles({
    name: 'curriculo.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.7\nQA\n%%EOF'),
  });
  let submissions = 0;
  await page.route('**/api/trabalhe-conosco', async (route) => {
    submissions++;
    const request = route.request();
    const form = await new Response(new Uint8Array(request.postDataBuffer()!), {
      headers: { 'Content-Type': request.headers()['content-type'] },
    }).formData();
    expect(form.get('loja')).toBe('7');
    expect(form.get('nome')).toBe('João Silva');
    expect(form.get('pcd')).toBe('on');
    expect(form.get('primeiroEmprego')).toBe('on');
    expect(form.get('cep')).toBe('14940000');
    const file = form.get('curriculo') as File;
    expect(file.name).toBe('curriculo.pdf');
    expect(await file.text()).toBe('%PDF-1.7\nQA\n%%EOF');
    for (const key of ['to', 'cc', 'bcc', 'recipient']) expect(form.has(key)).toBe(false);
    await route.fulfill({ json: { ok: true } });
  });
  await page.getByRole('button', { name: 'Enviar candidatura' }).click();
  await expect(store).toBeFocused();
  expect(await store.evaluate((element: HTMLSelectElement) => element.validity.valueMissing)).toBe(
    true,
  );
  expect(submissions).toBe(0);
  for (const [id] of stores) {
    await store.selectOption(id);
    await expect(store).toHaveValue(id);
  }
  await store.focus();
  await store.press('Home');
  await store.press('ArrowDown');
  await expect(store).toHaveValue('1');
  await store.selectOption('7');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Enviar candidatura' }).click();
  await expect(store).toHaveValue('');
  expect(submissions).toBe(1);
});

for (const theme of ['light', 'dark']) {
  test(`cards, imagens e formulário responsivos no tema ${theme}`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem('salina-theme', value), theme);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/trabalhe-conosco');
    for (const width of [360, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 1000 });
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await page.getByRole('combobox', { name: label }).selectOption('1');
      await expect(page.getByRole('button', { name: 'Enviar candidatura' })).toBeVisible();
      const images = page.locator('aside img');
      await expect(images).toHaveCount(2);
      for (const image of await images.all()) {
        await expect(image).toBeVisible();
        await expect
          .poll(() =>
            image.evaluate(
              (element: HTMLImageElement) => element.complete && element.naturalWidth > 0,
            ),
          )
          .toBe(true);
        const dimensions = await image.evaluate((element: HTMLImageElement) => {
          const rect = element.getBoundingClientRect();
          return {
            width: rect.width,
            ratio: rect.width / rect.height,
            naturalRatio: element.naturalWidth / element.naturalHeight,
            fit: getComputedStyle(element).objectFit,
          };
        });
        expect(dimensions.width).toBeGreaterThanOrEqual(250);
        expect(Math.abs(dimensions.ratio - dimensions.naturalRatio)).toBeLessThan(0.01);
        expect(dimensions.fit).toBe('contain');
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await page.screenshot({ path: `test-results/careers-${theme}-${width}.png`, fullPage: true });
    }
    expect(errors).toEqual([]);
  });
}

for (const saved of [null, 'light', 'dark', 'invalid']) {
  test(`tema antes da hidratação e após recarregar com preferência ${saved}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    if (saved !== null)
      await page.addInitScript((value) => {
        if (sessionStorage.getItem('theme-seeded')) return;
        localStorage.setItem('salina-theme', value);
        sessionStorage.setItem('theme-seeded', 'true');
      }, saved);
    // Delay hydration so the assertion observes the inline initializer alone.
    await page.route('**/_next/**/*.js*', (route) => route.abort());
    await page.goto('/trabalhe-conosco');
    const expected = saved === 'dark' ? 'dark' : 'light';
    await expect(page.locator('html')).toHaveAttribute('data-theme', expected);
    expect(await page.evaluate(() => localStorage.getItem('salina-theme'))).toBe(saved);
    await page.unroute('**/_next/**/*.js*');
    await page.reload();
    await expect(
      page.getByRole('button', {
        name: expected === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro',
      }),
    ).toBeVisible();
    for (const next of [expected === 'dark' ? 'light' : 'dark', expected]) {
      await page
        .getByRole('button', { name: next === 'dark' ? 'Ativar tema escuro' : 'Ativar tema claro' })
        .click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', next);
      expect(await page.evaluate(() => localStorage.getItem('salina-theme'))).toBe(next);
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-theme', next);
    }
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', expected);
  });
}

test('sem acesso ao localStorage o tema inicia claro e o botão continua funcionando', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Storage blocked');
      },
    }),
  );
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/trabalhe-conosco');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Ativar tema escuro' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Ativar tema claro' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { PromotionFeed } from '../../lib/promotions';

const widths = [360, 390, 768, 1440, 1920, 360];
const referenceNames = ['cafe', 'coca', 'oleo', 'omo'];

async function feed(page: Page, urls: string[]) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route(/^https?:\/\//, (route) => {
    const url = new URL(route.request().url());
    return ['127.0.0.1', 'localhost'].includes(url.hostname) ? route.fallback() : route.abort();
  });
  const data: PromotionFeed = {
    serverTime: new Date().toISOString(),
    nextTransitionAt: null,
    items: urls.map((imageUrl, index) => ({
      id: `frame-${index}`,
      kind: 'offer',
      title: `Oferta ${index + 1}`,
      imageAlt: `Arte completa ${index + 1}`,
      imageUrl,
      description: '',
      ctaLabel: '',
      ctaUrl: '',
      endsAt: new Date(Date.now() + 86400000).toISOString(),
    })),
  };
  await page.route('**/api/promocoes', (route) => route.fulfill({ json: data }));
}

async function boxes(page: Page) {
  return page.locator('.promotion-offer-open').evaluateAll((elements) =>
    elements.map((element) => {
      const { width, height, top, bottom } = element.getBoundingClientRect();
      return { width, height, top, bottom };
    }),
  );
}

async function verifyFrames(page: Page, name: string) {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 1000 });
    const frames = await boxes(page);
    expect(frames).toHaveLength(4);
    for (const frame of frames) {
      expect(frame.width).toBe(frames[0].width);
      expect(frame.height).toBe(frames[0].height);
      expect(frame.top).toBe(frames[0].top);
      expect(frame.bottom).toBe(frames[0].bottom);
      expect(Math.abs(frame.height - (frame.width * 3508) / 2480)).toBeLessThan(0.02);
    }
    const track = await page.locator('.promotion-offer-track').boundingBox();
    const card = await page.locator('.promotion-offer').first().boundingBox();
    const columns = width < 640 ? 1 : width < 1024 ? 2 : 4;
    expect(Math.abs(card!.width * columns + 16 * (columns - 1) - track!.width)).toBeLessThan(0.1);
    const images = await page.locator('.promotion-offer-open img').evaluateAll((elements) =>
      elements.map((element) => {
        const image = element as HTMLImageElement;
        const frame = image.closest('button')!.getBoundingClientRect();
        const rect = image.getBoundingClientRect();
        const style = getComputedStyle(image);
        const scale = Math.min(rect.width / image.naturalWidth, rect.height / image.naturalHeight);
        return {
          fit: style.objectFit,
          position: style.objectPosition,
          width: rect.width,
          height: rect.height,
          frameWidth: frame.width,
          frameHeight: frame.height,
          paintedWidth: image.naturalWidth * scale,
          paintedHeight: image.naturalHeight * scale,
          radius: style.borderRadius,
        };
      }),
    );
    for (const image of images) {
      expect(image.fit).toBe('contain');
      expect(image.position).toBe('50% 50%');
      expect(image.radius).toBe('12px');
      expect(image.width).toBe(image.frameWidth);
      expect(image.height).toBe(image.frameHeight);
      expect(image.paintedWidth).toBeLessThanOrEqual(image.frameWidth + 0.01);
      expect(image.paintedHeight).toBeLessThanOrEqual(image.frameHeight + 0.01);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    const section = page.getByRole('region', { name: 'Ofertas em destaque', exact: true });
    await section.screenshot({ path: `test-results/offer-frames-${name}-${width}.png` });
    if (width < 1024) {
      for (let index = 0; index < 4; index++) {
        const card = page.locator('.promotion-offer-open').nth(index);
        await card.scrollIntoViewIfNeeded();
        await expect(card).toBeInViewport();
        await card.screenshot({ path: `test-results/offer-art-${name}-${width}-${index}.png` });
      }
    }
    console.log(`${name} ${width}px: 4 quadros ${frames[0].width} x ${frames[0].height}px`);
  }
  await page.locator('.promotion-offer-open').first().click();
  const dialog = page.getByRole('dialog', { name: 'Oferta 1', exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('img')).toBeVisible();
  await dialog.getByRole('button', { name: 'Fechar', exact: true }).click();
  await expect(dialog).not.toBeVisible();
}

for (const [name, dimensions] of [
  [
    'mixed',
    [
      [600, 800],
      [600, 800],
      [600, 850],
      [2480, 3508],
    ],
  ],
  [
    'future',
    [
      [800, 800],
      [1200, 600],
      [600, 1400],
      [2480, 3508],
    ],
  ],
] as const) {
  test(`ofertas ${name}: quadros iguais, imagem inteira e sem salto após carregar`, async ({
    page,
  }) => {
    const urls = dimensions.map((_, index) => `/qa-frame-${index}.svg`);
    await feed(page, urls);
    let release!: () => void;
    const pending = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route('**/qa-frame-*.svg', async (route) => {
      const index = Number(
        route
          .request()
          .url()
          .match(/qa-frame-(\d)/)![1],
      );
      const [width, height] = dimensions[index];
      await pending;
      await route.fulfill({
        contentType: 'image/svg+xml',
        body: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
          <rect width="100%" height="100%" fill="#fff"/>
          <rect x="8" y="8" width="${width - 16}" height="${height - 16}" fill="none" stroke="#284c97" stroke-width="8"/>
          <text x="24" y="50" font-size="30" fill="#284c97">LOGO / PRODUTO</text>
          <text x="24" y="${height / 2}" font-size="40" fill="#b91c1c">R$ 12,99</text>
          <text x="24" y="${height - 24}" font-size="24" fill="#000">VALIDADE / RODAPÉ</text>
        </svg>`,
      });
    });
    await page.setViewportSize({ width: 1440, height: 1000 });
    try {
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await expect(page.locator('.promotion-offer-open')).toHaveCount(4);
      await page
        .getByRole('region', { name: 'Ofertas em destaque', exact: true })
        .scrollIntoViewIfNeeded();
      const before = await boxes(page);
      release();
      await page
        .locator('.promotion-offer-open img')
        .evaluateAll((images) =>
          Promise.all(images.map((image) => (image as HTMLImageElement).decode())),
        );
      expect(await boxes(page)).toEqual(before);
      await verifyFrames(page, name);
    } finally {
      release();
    }
  });
}

test('quatro artes locais: textos, preços e rodapés preservados em todas as larguras', async ({
  page,
}) => {
  const directory = process.env.TEST_OFFER_ART_DIR;
  test.skip(!directory, 'Informe TEST_OFFER_ART_DIR com as quatro artes locais de referência.');
  await feed(
    page,
    referenceNames.map((name) => `/qa-reference-${name}.png`),
  );
  await page.route('**/qa-reference-*.png', async (route) => {
    const name = route
      .request()
      .url()
      .match(/qa-reference-(\w+)\.png/)![1];
    expect(referenceNames).toContain(name);
    await route.fulfill({
      contentType: 'image/png',
      body: await readFile(path.join(directory!, `${name}.png`)),
    });
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  await expect(page.locator('.promotion-offer-open')).toHaveCount(4);
  await page
    .locator('.promotion-offer-open img')
    .evaluateAll((images) =>
      Promise.all(images.map((image) => (image as HTMLImageElement).decode())),
    );
  await verifyFrames(page, 'references');
});

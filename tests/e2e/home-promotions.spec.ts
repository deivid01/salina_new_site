import { test, expect, type Page } from '@playwright/test';
import type { PromotionFeed, PublicPromotion } from '../../lib/promotions';

async function openHomeWithClock(page: Page, items?: PublicPromotion[]) {
  const now = Date.now();
  // Let hydration finish before pausing; hovering prevents autoplay during the time jump.
  await page.clock.install({ time: now - 60000 });
  const feed = await openHome(page, items);
  await page.getByRole('region', { name: 'Promoções do Salina' }).hover();
  await page.clock.pauseAt(now);
  return feed;
}

function promotion(id: string, kind: 'banner' | 'offer'): PublicPromotion {
  return {
    id,
    kind,
    title: `Promoção ${id}`,
    description: '',
    imageAlt: `Arte ${id}`,
    imageUrl: kind === 'banner' ? '/qa-banner.svg' : '/qa-offer.svg',
    ctaLabel: 'Consultar jornal',
    ctaUrl: '/jornal',
    endsAt: new Date(Date.now() + 86400000).toISOString(),
  };
}

async function openHome(
  page: Page,
  items = [
    promotion('1', 'banner'),
    promotion('2', 'banner'),
    ...Array.from({ length: 5 }, (_, i) => promotion(`oferta-${i}`, 'offer')),
  ],
) {
  const feed: PromotionFeed = {
    items,
    serverTime: new Date().toISOString(),
    nextTransitionAt: null,
  };
  await page.route('**/api/promocoes', (route) => route.fulfill({ json: feed }));
  await page.route('**/qa-*.svg', (route) => {
    const banner = route.request().url().endsWith('qa-banner.svg');
    return route.fulfill({
      contentType: 'image/svg+xml',
      body: `<svg xmlns="http://www.w3.org/2000/svg" width="${banner ? 1920 : 600}" height="${banner ? 600 : 850}"><rect width="100%" height="100%" fill="#284c97"/><text x="50%" y="50%" text-anchor="middle" fill="white" font-size="60">Oferta de teste</text></svg>`,
    });
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Confira nossas ofertas' })).toBeVisible();
  if (items.length) await expect(page.getByAltText(items[0].imageAlt).first()).toBeVisible();
  return feed;
}

test('banner proporcional, destaques após os cards e larguras de 360 a 1920 px', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openHome(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Confira as ofertas da semana no Salina.',
  );
  await expect(
    page.getByText('Veja o jornal, acompanhe as promoções e compre online pelo Salina em Casa.'),
  ).toBeVisible();
  for (const width of [1440, 1920, 768, 390, 360, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    const measurements = await page.evaluate(async () => {
      const image = document.querySelector<HTMLImageElement>(
        '.promotion-hero [role="group"]:not([hidden]) img',
      )!;
      await image.decode();
      const frame = image.parentElement!.getBoundingClientRect();
      const art = image.getBoundingClientRect();
      const offers = document.querySelector('#confira-nossas-ofertas')!;
      const featured = document.querySelector('#featured-offers-title')!.closest('section')!;
      const track = document.querySelector('.promotion-offer-track')!;
      const card = track.querySelector('article')!.getBoundingClientRect();
      return {
        controlsOnImage: (() => {
          const controls = document.querySelector('.promotion-controls')!.getBoundingClientRect();
          return controls.top >= frame.top - 1 && controls.bottom <= frame.bottom + 1;
        })(),
        offerFooter: !!document.querySelector('.promotion-offer-open h3, .promotion-offer-open p'),
        frameHeight: frame.height,
        imageHeight: art.height,
        imageWidth: art.width,
        naturalRatio: image.naturalWidth / image.naturalHeight,
        immediatelyAfter: offers.nextElementSibling === featured,
        afterCards: featured.getBoundingClientRect().top >= offers.getBoundingClientRect().bottom,
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
        trackWidth: track.clientWidth,
        cardWidth: card.width,
      };
    });
    expect(measurements.controlsOnImage).toBe(true);
    expect(measurements.offerFooter).toBe(false);
    expect(measurements.immediatelyAfter).toBe(true);
    expect(measurements.afterCards).toBe(true);
    expect(measurements.overflow).toBe(false);
    expect(Math.abs(measurements.frameHeight - measurements.imageHeight)).toBeLessThan(1);
    expect(
      Math.abs(measurements.imageHeight - measurements.imageWidth / measurements.naturalRatio),
    ).toBeLessThan(1);
    if (width < 640) expect(measurements.imageWidth).toBeGreaterThan(width - 40);
    expect(measurements.imageWidth).toBeLessThanOrEqual(1120);
    const columns = width < 640 ? 1 : width < 1024 ? 2 : 4;
    expect(
      Math.abs(measurements.cardWidth * columns + 16 * (columns - 1) - measurements.trackWidth),
    ).toBeLessThan(2);
    await page.screenshot({ path: `test-results/home-layout-${width}.png`, fullPage: true });
  }
});

test('autoplay em cinco segundos, loop, reinício do relógio e pausa explícita', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openHomeWithClock(page);
  const hero = page.getByRole('region', { name: 'Promoções do Salina' });
  const first = hero.getByRole('button', { name: 'Mostrar banner 1' });
  const second = hero.getByRole('button', { name: 'Mostrar banner 2' });
  await hero.hover();
  await page.mouse.move(0, 0);
  await page.clock.runFor(4999);
  await expect(first).toHaveAttribute('aria-current', 'true');
  await page.clock.runFor(1);
  await expect(second).toHaveAttribute('aria-current', 'true');
  await page.clock.runFor(5000);
  await expect(first).toHaveAttribute('aria-current', 'true');
  await page.clock.runFor(4000);
  // An indicator already selected must also restart the interval, independently of focus/hover.
  await first.dispatchEvent('click');
  await page.clock.runFor(4999);
  await expect(first).toHaveAttribute('aria-current', 'true');
  await page.clock.runFor(1);
  await expect(second).toHaveAttribute('aria-current', 'true');
  await hero.getByRole('button', { name: 'Pausar rotação automática' }).click();
  await page.getByRole('heading', { level: 1 }).click();
  await page.clock.runFor(15000);
  await expect(second).toHaveAttribute('aria-current', 'true');
  await hero.getByRole('button', { name: 'Ativar rotação automática' }).click();
  await page.getByRole('heading', { level: 1 }).click();
  await page.clock.runFor(5000);
  await expect(first).toHaveAttribute('aria-current', 'true');
});

test('hover, foco, navegação manual e alteração de movimento reduzido', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openHomeWithClock(page);
  const hero = page.getByRole('region', { name: 'Promoções do Salina' });
  const first = hero.getByRole('button', { name: 'Mostrar banner 1' });
  const second = hero.getByRole('button', { name: 'Mostrar banner 2' });
  await hero.hover();
  await page.clock.runFor(15000);
  await expect(first).toHaveAttribute('aria-current', 'true');
  await hero.getByRole('button', { name: 'Próximo banner' }).focus();
  await page.mouse.move(0, 0);
  await page.clock.runFor(15000);
  await expect(first).toHaveAttribute('aria-current', 'true');
  await page.keyboard.press('Enter');
  await expect(second).toHaveAttribute('aria-current', 'true');
  await page.keyboard.press('ArrowLeft');
  await expect(first).toHaveAttribute('aria-current', 'true');
  await page.getByRole('heading', { level: 1 }).click();
  await page.clock.runFor(5000);
  await expect(second).toHaveAttribute('aria-current', 'true');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(hero.getByRole('button', { name: 'Pausar rotação automática' })).toHaveCount(0);
  await page.clock.runFor(15000);
  await expect(second).toHaveAttribute('aria-current', 'true');
  await hero.getByRole('button', { name: 'Próximo banner' }).click();
  await expect(first).toHaveAttribute('aria-current', 'true');
  await page.getByRole('heading', { level: 1 }).click();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(hero.getByRole('button', { name: 'Pausar rotação automática' })).toBeVisible();
  await page.clock.runFor(5000);
  await expect(second).toHaveAttribute('aria-current', 'true');
});

test('swipe horizontal navega nos dois sentidos; scroll vertical e toque cancelado não navegam', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await openHome(page);
  const hero = page.getByRole('region', { name: 'Promoções do Salina' });
  const swipe = async (x: number, y: number, cancel = false) =>
    hero.evaluate(
      (element, delta) => {
        const dispatch = (name: string, x: number, y: number) => {
          const event = new Event(name, { bubbles: true });
          Object.assign(event, {
            touches: [{ clientX: x, clientY: y }],
            changedTouches: [{ clientX: x, clientY: y }],
          });
          element.dispatchEvent(event);
        };
        dispatch('touchstart', 200, 200);
        if (delta.cancel) dispatch('touchcancel', 200, 200);
        dispatch('touchend', 200 + delta.x, 200 + delta.y);
      },
      { x, y, cancel },
    );
  await swipe(-100, 5);
  await expect(hero.getByRole('button', { name: 'Mostrar banner 2' })).toHaveAttribute(
    'aria-current',
    'true',
  );
  await swipe(100, 5);
  await expect(hero.getByRole('button', { name: 'Mostrar banner 1' })).toHaveAttribute(
    'aria-current',
    'true',
  );
  await swipe(-80, 200);
  await swipe(-100, 0, true);
  await expect(hero.getByRole('button', { name: 'Mostrar banner 1' })).toHaveAttribute(
    'aria-current',
    'true',
  );
});

test('movimento reduzido inicial, banner único e feed vazio preservam o conteúdo da home', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const feed = await openHomeWithClock(page, [promotion('1', 'banner')]);
  await page.clock.runFor(15000);
  await expect(page.getByRole('button', { name: 'Próximo banner' })).toHaveCount(0);
  await expect(page.getByAltText('Arte 1')).toBeVisible();
  feed.items = [];
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.getByRole('region', { name: 'Promoções do Salina' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Ofertas em destaque' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Confira nossas ofertas' })).toBeVisible();
});

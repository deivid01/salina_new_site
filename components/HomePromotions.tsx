'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { promotionDateLabel, type PromotionFeed, type PublicPromotion } from '../lib/promotions';

function PromotionImage({
  item,
  priority = false,
  className = '',
}: {
  item: PublicPromotion;
  priority?: boolean;
  className?: string;
}) {
  // The media endpoint enforces validity on every request. The optimizer's persistent
  // cache would outlive that validity and cannot forward the admin preview cookie.
  return (
    <Image
      src={item.imageUrl}
      alt={item.imageAlt}
      width={item.kind === 'banner' ? 1920 : 2480}
      height={item.kind === 'banner' ? 600 : 3508}
      unoptimized
      priority={priority}
      className={`promotion-image ${className}`}
      sizes="(max-width: 767px) 100vw, 1120px"
    />
  );
}

function BannerCarousel({ items }: { items: PublicPromotion[] }) {
  const [selectedId, setSelectedId] = useState(items[0]?.id);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [hidden, setHidden] = useState(false);
  const [interaction, setInteraction] = useState(0);
  const current = Math.max(
    0,
    items.findIndex((item) => item.id === selectedId),
  );
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const select = (id: string) => {
    setSelectedId(id);
    setInteraction((value) => value + 1);
  };
  const move = (direction: number) =>
    select(items[(current + direction + items.length) % items.length].id);
  const autoplay = !hovered && !focused && !paused && !reducedMotion && !hidden;
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => setReducedMotion(media.matches);
    const updateVisibility = () => setHidden(document.visibilityState !== 'visible');
    updateMotion();
    updateVisibility();
    media.addEventListener('change', updateMotion);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => {
      media.removeEventListener('change', updateMotion);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);
  useEffect(() => {
    if (!autoplay || items.length < 2) return;
    const timer = setTimeout(() => {
      setSelectedId(items[(current + 1) % items.length].id);
    }, 5000);
    return () => clearTimeout(timer);
  }, [autoplay, current, items, interaction]);
  if (!items.length) return null;
  return (
    <section
      className="promotion-hero"
      aria-label="Promoções do Salina"
      aria-roledescription="carrossel"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse' || event.pointerType === 'pen') setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      onKeyDown={(event) => {
        if (items.length > 1 && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
          event.preventDefault();
          move(event.key === 'ArrowRight' ? 1 : -1);
        }
      }}
      onTouchStart={(event) => {
        const touch = event.touches[0];
        touchStart.current = { x: touch.clientX, y: touch.clientY };
      }}
      onTouchEnd={(event) => {
        const start = touchStart.current;
        const touch = event.changedTouches[0];
        if (start && items.length > 1) {
          const deltaX = start.x - touch.clientX;
          const deltaY = start.y - touch.clientY;
          if (Math.abs(deltaX) > 60 && Math.abs(deltaX) > Math.abs(deltaY)) {
            move(deltaX > 0 ? 1 : -1);
          }
        }
        touchStart.current = null;
      }}
      onTouchCancel={() => {
        touchStart.current = null;
      }}
    >
      {items.map((item, index) => (
        <div
          key={item.id}
          hidden={current !== index}
          role="group"
          aria-roledescription="slide"
          aria-label={`${index + 1} de ${items.length}`}
        >
          <div className="promotion-hero-image">
            <PromotionImage item={item} priority={index === 0} />
          </div>
          {(item.title || item.description || item.ctaUrl) && (
            <div className="promotion-hero-caption">
              <div className="min-w-0">
                {item.title && (
                  <h2 className="text-xl font-bold text-primary md:text-2xl">{item.title}</h2>
                )}
                {item.description && (
                  <p className="mt-1 max-w-2xl text-sm text-slate-600 md:text-base">
                    {item.description}
                  </p>
                )}
              </div>
              {item.ctaUrl && (
                <a className="promotion-action shrink-0" href={item.ctaUrl}>
                  {item.ctaLabel}
                </a>
              )}
            </div>
          )}
        </div>
      ))}
      {items.length > 1 && (
        <div className="promotion-controls">
          <button
            type="button"
            className="promotion-arrow"
            aria-label="Banner anterior"
            onClick={() => move(-1)}
          >
            ‹
          </button>
          <div className="promotion-indicators" aria-label="Escolher banner">
            {items.map((item, index) => (
              <button
                type="button"
                key={item.id}
                className="promotion-dot"
                aria-label={`Mostrar banner ${index + 1}`}
                aria-current={current === index ? 'true' : undefined}
                onClick={() => select(item.id)}
              >
                <span />
              </button>
            ))}
          </div>
          <span className="sr-only" aria-live={autoplay ? 'off' : 'polite'} aria-atomic="true">
            Banner {current + 1} de {items.length}
          </span>
          <button
            type="button"
            className="promotion-arrow"
            aria-label="Próximo banner"
            onClick={() => move(1)}
          >
            ›
          </button>
          {!reducedMotion && (
            <button
              type="button"
              className="promotion-arrow promotion-autoplay"
              aria-label={paused ? 'Ativar rotação automática' : 'Pausar rotação automática'}
              onClick={() => setPaused((value) => !value)}
            >
              <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function OfferPreview({ item }: { item: PublicPromotion }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        className="promotion-offer-open"
        aria-label={`Ampliar oferta: ${item.title || item.imageAlt}`}
        onClick={() => dialog.current?.showModal()}
      >
        <div className="promotion-offer-image">
          <PromotionImage item={item} />
        </div>
        <div className="p-4 text-left">
          {item.title && <h3 className="font-bold text-slate-900">{item.title}</h3>}
          {item.description && <p className="mt-1 text-sm text-slate-600">{item.description}</p>}
          <p className="mt-2 text-xs text-slate-500">
            Até {promotionDateLabel(item.endsAt)} (Brasília)
          </p>
          <span className="mt-3 inline-block text-sm font-semibold text-primary">
            Ver oferta completa <span aria-hidden="true">↗</span>
          </span>
        </div>
      </button>
      <dialog
        ref={dialog}
        className="promotion-dialog"
        aria-label={item.title || 'Oferta em destaque'}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b bg-white px-4 py-2">
          <p className="font-semibold text-primary">{item.title || 'Oferta em destaque'}</p>
          <button
            autoFocus
            type="button"
            className="promotion-action"
            onClick={() => dialog.current?.close()}
          >
            Fechar
          </button>
        </div>
        <Image
          src={item.imageUrl}
          alt={item.imageAlt}
          width={2480}
          height={3508}
          unoptimized
          className="h-auto w-full"
        />
        {item.description && <p className="p-4 text-sm">{item.description}</p>}
      </dialog>
    </>
  );
}

function FeaturedOffers({ items }: { items: PublicPromotion[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const update = () =>
      setEdges({
        start: element.scrollLeft < 2,
        end: element.scrollLeft + element.clientWidth >= element.scrollWidth - 2,
      });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    element.addEventListener('scroll', update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      element.removeEventListener('scroll', update);
    };
  }, [items]);
  if (!items.length) return null;
  const move = (direction: number) =>
    track.current?.scrollBy({ left: direction * track.current.clientWidth, behavior: 'instant' });
  return (
    <section aria-labelledby="featured-offers-title" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2
            id="featured-offers-title"
            className="text-2xl font-bold tracking-tight text-primary md:text-3xl"
          >
            Ofertas em destaque
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Confira os produtos e as condições de cada oferta.
          </p>
        </div>
        <Link href="/jornal" className="promotion-text-link">
          Ver jornal completo <span aria-hidden="true">↗</span>
        </Link>
      </div>
      <div
        ref={track}
        className="promotion-offer-track"
        aria-label="Ofertas em destaque"
        tabIndex={0}
        onKeyDown={(event) => {
          if (
            event.target === event.currentTarget &&
            ['ArrowLeft', 'ArrowRight'].includes(event.key)
          ) {
            event.preventDefault();
            move(event.key === 'ArrowRight' ? 1 : -1);
          }
        }}
      >
        {items.map((item) => (
          <article key={item.id} className="promotion-offer">
            <OfferPreview item={item} />
          </article>
        ))}
      </div>
      {!(edges.start && edges.end) && (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            className="promotion-arrow"
            aria-label="Ofertas anteriores"
            disabled={edges.start}
            onClick={() => move(-1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="promotion-arrow"
            aria-label="Próximas ofertas"
            disabled={edges.end}
            onClick={() => move(1)}
          >
            ›
          </button>
        </div>
      )}
    </section>
  );
}

export default function HomePromotions({
  initial,
  children,
}: {
  initial: PromotionFeed | null;
  children: ReactNode;
}) {
  const [feed, setFeed] = useState(initial);
  useEffect(() => {
    if (!initial) return;
    let timer: ReturnType<typeof setTimeout>;
    let disposed = false;
    let current = initial;
    let serverAnchor = Date.parse(initial.serverTime);
    let localAnchor = performance.now();
    let refreshing = false;
    const controller = new AbortController();
    const now = () => serverAnchor + performance.now() - localAnchor;
    const removeExpired = () => {
      current = {
        ...current,
        items: current.items.filter((item) => item.endsAt && Date.parse(item.endsAt) > now()),
      };
      setFeed(current);
    };
    const arm = () => {
      clearTimeout(timer);
      const boundaries = [current.nextTransitionAt, ...current.items.map((item) => item.endsAt)]
        .filter((date): date is string => Boolean(date))
        .map(Date.parse)
        .filter((date) => date > now());
      if (!boundaries.length) return;
      const delay = Math.min(...boundaries) - now();
      timer = setTimeout(
        () => {
          if (delay > 2147483647) arm();
          else {
            removeExpired();
            arm();
            void refresh();
          }
        },
        Math.min(delay + 50, 2147483647),
      );
    };
    const refresh = async () => {
      if (refreshing || disposed) return;
      refreshing = true;
      removeExpired();
      const requestedAt = performance.now();
      try {
        const response = await fetch('/api/promocoes', {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Promoções indisponíveis');
        const data: PromotionFeed = await response.json();
        if (disposed) return;
        current = data;
        // Conservatively include transport time so a slow response cannot extend validity.
        serverAnchor = Date.parse(data.serverTime) + performance.now() - requestedAt;
        localAnchor = performance.now();
        removeExpired();
      } catch {
        // Keep valid items only; a failed refresh must never prolong an expired offer.
      } finally {
        refreshing = false;
        if (!disposed) arm();
      }
    };
    const resume = () => {
      if (document.visibilityState === 'visible') {
        removeExpired();
        arm();
        void refresh();
      }
    };
    // Also revalidate a page restored from the browser's back/forward cache.
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) void refresh();
    };
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('pageshow', restore);
    timer = setTimeout(() => {
      removeExpired();
      arm();
      // Next's client navigation can restore an old server payload independently of bfcache.
      void refresh();
    }, 0);
    return () => {
      disposed = true;
      clearTimeout(timer);
      controller.abort();
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('pageshow', restore);
    };
  }, [initial]);
  return (
    <div className="home-promotions space-y-16">
      {feed ? (
        <BannerCarousel items={feed.items.filter((item) => item.kind === 'banner')} />
      ) : (
        <p role="status" className="text-sm text-slate-600">
          As ofertas em destaque estão temporariamente indisponíveis.
        </p>
      )}
      {children}
      {feed && <FeaturedOffers items={feed.items.filter((item) => item.kind === 'offer')} />}
    </div>
  );
}

'use client';

import Link from 'next/link';
import BannerCarousel from './BannerCarousel';
import ImageLightbox from './ImageLightbox';
import Image from 'next/image';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { promotionDateLabel, type PromotionFeed, type PublicPromotion } from '../lib/promotions';

function OfferPreview({ item }: { item: PublicPromotion }) {
  return (
    <ImageLightbox
      src={item.imageUrl}
      alt={item.imageAlt}
      title={item.title || 'Oferta em destaque'}
      label={`Ampliar oferta: ${item.title || item.imageAlt}`}
      trigger={
        <span className="promotion-offer-media">
          <Image
            src={item.imageUrl}
            alt={item.imageAlt}
            fill
            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 280px"
            unoptimized
            className="promotion-image"
          />
        </span>
      }
    >
      {item.description && <p>{item.description}</p>}
      <p className="text-sm text-slate-500">Até {promotionDateLabel(item.endsAt)} (Bras?lia)</p>
    </ImageLightbox>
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

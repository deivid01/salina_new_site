'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { PublicPromotion } from '../lib/promotions';
import Image from 'next/image';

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

export default function BannerCarousel({
  items,
  label = 'Promoções do Salina',
  renderImage,
}: {
  items: PublicPromotion[];
  label?: string;
  renderImage?: (item: PublicPromotion, index: number) => ReactNode;
}) {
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
      aria-label={label}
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
        if ((event.target as HTMLElement).closest('dialog')) return;
        if (items.length > 1 && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
          event.preventDefault();
          move(event.key === 'ArrowRight' ? 1 : -1);
        }
      }}
      onTouchStart={(event) => {
        if ((event.target as HTMLElement).closest('dialog')) return;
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
            {renderImage ? (
              renderImage(item, index)
            ) : item.ctaUrl ? (
              <a href={item.ctaUrl} aria-label={item.ctaLabel || item.title || item.imageAlt}>
                <PromotionImage item={item} priority={index === 0} />
              </a>
            ) : (
              <PromotionImage item={item} priority={index === 0} />
            )}
          </div>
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

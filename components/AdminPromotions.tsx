'use client';

import Image from 'next/image';
import { useCallback, useEffect, useState } from 'react';
import {
  PROMOTION_STATUS_LABELS,
  promotionDateLabel,
  promotionStatus,
  type Promotion,
  type PromotionKind,
} from '../lib/promotions';
import PromotionEditor from './PromotionEditor';

type Listing = { items: Promotion[]; hasMore: boolean; serverTime: string };
const statusClasses = {
  active: 'bg-emerald-50 text-emerald-800',
  scheduled: 'bg-blue-50 text-blue-800',
  expired: 'bg-amber-50 text-amber-800',
  disabled: 'bg-slate-100 text-slate-600',
  draft: 'bg-slate-100 text-slate-600',
  archived: 'bg-slate-100 text-slate-600',
};
export default function AdminPromotions({ kind }: { kind: PromotionKind }) {
  const [listing, setListing] = useState<Listing | null>(null);
  const [archived, setArchived] = useState(false);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Promotion | null | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [now, setNow] = useState(0);
  const load = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const response = await fetch(
          `/api/adm/promocoes?kind=${kind}&archived=${archived}&page=${page}`,
          { cache: 'no-store', signal },
        );
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Não foi possível carregar as promoções.');
        if (!signal?.aborted) {
          setError('');
          setListing(data);
          setNow(Date.parse(data.serverTime));
        }
      } catch (error) {
        if (!signal?.aborted)
          setError(error instanceof Error ? error.message : 'Falha de conexão.');
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [kind, archived, page],
  );
  useEffect(() => {
    const controller = new AbortController();
    // State updates in load occur after the request settles; this effect owns cancellation.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);
  useEffect(() => {
    if (!listing) return;
    const future = listing.items
      .flatMap((item) => [item.startsAt, item.endsAt])
      .filter((value): value is string => Boolean(value))
      .map(Date.parse)
      .filter((value) => value > now);
    if (!future.length) return;
    const wait = Math.min(Math.min(...future) - now + 50, 2147483647);
    const timer = setTimeout(() => setNow(now + wait), wait);
    return () => clearTimeout(timer);
  }, [listing, now]);
  async function mutate(item: Promotion, action: 'toggle' | 'archive' | 'restore') {
    setBusy(true);
    setMessage('');
    setError('');
    const form = new FormData();
    form.set('id', item.id);
    form.set('action', action);
    form.set('enabled', String(!item.enabled));
    try {
      const response = await fetch('/api/adm/promocoes', { method: 'POST', body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Não foi possível atualizar.');
      setMessage(
        action === 'archive'
          ? 'Promoção arquivada. Você pode restaurá-la em Arquivados.'
          : action === 'restore'
            ? 'Promoção restaurada e desativada. Revise a validade antes de ativar.'
            : 'Exibição atualizada.',
      );
      await load();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Falha de conexão.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="admin-promotions rounded-3xl border border-slate-100 bg-white shadow-sm"
      aria-labelledby={`admin-${kind}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5 sm:px-7">
        <div>
          <h3 id={`admin-${kind}`} className="font-bold text-slate-800">
            {kind === 'banner' ? 'Banners promocionais' : 'Ofertas em destaque'}
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Página inicial · Exibição automática pela validade
          </p>
        </div>
        <button type="button" className="promotion-action" onClick={() => setEditing(null)}>
          {kind === 'banner' ? 'Novo banner' : 'Nova oferta'}
        </button>
      </div>
      <div className="space-y-4 p-5 sm:px-7">
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={archived}
              disabled={busy}
              onChange={(event) => {
                setLoading(true);
                setArchived(event.target.checked);
                setPage(1);
              }}
            />
            Arquivados
          </label>
          <span className="text-xs text-slate-500">
            Horário de Brasília · Menor ordem aparece primeiro
          </span>
        </div>
        {message && (
          <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
            {message}
          </p>
        )}
        {error && (
          <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
            <button
              type="button"
              className="ml-3 underline"
              onClick={() => {
                setLoading(true);
                void load();
              }}
            >
              Tentar novamente
            </button>
          </div>
        )}
        {loading ? (
          <p className="py-5 text-sm text-slate-500">Carregando promoções…</p>
        ) : (
          !error && (
            <>
              {!listing?.items.length && (
                <p className="rounded-lg bg-slate-50 p-5 text-sm text-slate-500">
                  {archived
                    ? 'Nenhum item arquivado nesta página.'
                    : 'Nenhum item cadastrado nesta página. Adicione uma imagem e defina a validade.'}
                </p>
              )}
              {listing?.items.map((item) => {
                const status = promotionStatus(item, now);
                return (
                  <article
                    key={item.id}
                    className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row"
                  >
                    <div className="relative h-28 w-24 shrink-0 rounded-lg bg-slate-50">
                      <Image
                        src={item.imageUrl}
                        alt={item.imageAlt}
                        fill
                        unoptimized
                        className="object-contain"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-semibold text-slate-800">
                          {item.title || item.imageAlt}
                        </h4>
                        <span
                          className={`rounded-md px-2 py-1 text-xs font-semibold ${statusClasses[status]}`}
                        >
                          {PROMOTION_STATUS_LABELS[status]}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {promotionDateLabel(item.startsAt)} até {promotionDateLabel(item.endsAt)} ·
                        Ordem {item.displayOrder}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {archived ? (
                          <button
                            type="button"
                            className="btn btn-ghost text-xs"
                            disabled={busy}
                            onClick={() => void mutate(item, 'restore')}
                          >
                            Restaurar
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="btn btn-ghost text-xs"
                              disabled={busy}
                              onClick={() => setEditing(item)}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost text-xs"
                              disabled={busy}
                              onClick={() => void mutate(item, 'toggle')}
                            >
                              {item.enabled ? 'Desativar' : 'Ativar'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost text-xs"
                              disabled={busy}
                              onClick={() => void mutate(item, 'archive')}
                            >
                              Arquivar
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </>
          )
        )}
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <button
            type="button"
            className="btn btn-ghost"
            disabled={page === 1 || loading || busy}
            onClick={() => {
              setLoading(true);
              setPage((value) => value - 1);
            }}
          >
            Anteriores
          </button>
          <span>Página {page}</span>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={!listing?.hasMore || loading || busy}
            onClick={() => {
              setLoading(true);
              setPage((value) => value + 1);
            }}
          >
            Próximos
          </button>
        </div>
      </div>
      {editing !== undefined && (
        <PromotionEditor
          kind={kind}
          item={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            setMessage('Promoção salva. A validade controla a exibição no site.');
            void load();
          }}
        />
      )}
    </section>
  );
}

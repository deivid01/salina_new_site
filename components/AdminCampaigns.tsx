'use client';

import Image from 'next/image';
import { useCallback, useEffect, useState } from 'react';
import { campaignStatus, type CampanhaData, type CampanhaItem } from '../lib/campaign';
import { PROMOTION_STATUS_LABELS } from '../lib/promotions';
import CampaignEditor from './CampaignEditor';

export default function AdminCampaigns() {
  const [data, setData] = useState<CampanhaData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editor, setEditor] = useState<{ item: CampanhaItem | null } | null>(null);
  const [now, setNow] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [metaVersion, setMetaVersion] = useState(0);
  const load = useCallback(async () => {
    try {
      const response = await fetch('/api/adm/campanha', { cache: 'no-store' });
      if (!response.ok) throw new Error('Não foi possível carregar as campanhas.');
      setData(await response.json());
      setNow(Date.now());
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Falha de conexão.');
    }
  }, []);
  useEffect(() => {
    // The asynchronous request initializes the editor from persisted content.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);
  useEffect(() => {
    const protect = (event: BeforeUnloadEvent) => {
      if (dirty) event.preventDefault();
    };
    window.addEventListener('beforeunload', protect);
    return () => window.removeEventListener('beforeunload', protect);
  }, [dirty]);
  async function mutate(form: FormData, meta = false) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch('/api/adm/campanha', { method: 'POST', body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Não foi possível salvar.');
      setData(result.data);
      setNow(Date.now());
      setMessage('Campanhas atualizadas.');
      if (meta) setDirty(false);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : 'Falha de conexão. Seus dados foram mantidos.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="admin-promotions rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7"
      aria-label="Campanhas"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Campanhas</h2>
        <button
          className="promotion-action"
          disabled={!data || busy || dirty}
          onClick={() => setEditor({ item: null })}
        >
          Nova campanha
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-4 text-red-700">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="mt-4 text-green-700">
          {message}
        </p>
      )}
      {!data ? (
        <p role="status" className="py-6">
          {error ? 'Recarregue a página para tentar novamente.' : 'Carregando campanhas…'}
        </p>
      ) : (
        <>
          <form
            key={metaVersion}
            className="my-6 space-y-4"
            onChange={() => {
              setDirty(true);
            }}
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              form.set('action', 'update-meta');
              void mutate(form, true);
            }}
          >
            <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 p-4">
              <p className="text-sm">Ocultar campanhas do site</p>
              <button
                type="button"
                role="switch"
                aria-label="Ocultar campanhas do site"
                aria-checked={!data.ativa}
                disabled={busy || dirty}
                className="btn btn-ghost"
                onClick={() => {
                  const form = new FormData();
                  form.set('action', 'update-meta');
                  form.set('ativa', String(!data.ativa));
                  void mutate(form);
                }}
              >
                {data.ativa ? 'Não' : 'Sim'}
              </button>
            </div>
            <label className="block text-sm font-semibold">
              Título da página
              <input
                name="titulo"
                className="input mt-1"
                required
                maxLength={160}
                defaultValue={data.titulo}
              />
            </label>
            <label className="block text-sm font-semibold">
              Apresentação
              <textarea
                name="descricao"
                className="input mt-1"
                required
                maxLength={5000}
                rows={3}
                defaultValue={data.descricao}
              />
            </label>
            <div className="flex flex-wrap gap-3">
              <button disabled={busy} className="btn btn-ghost">
                Salvar apresentação
              </button>
              {dirty && (
                <button
                  type="button"
                  disabled={busy}
                  className="btn btn-ghost"
                  onClick={() => {
                    if (confirm('Descartar as alterações da apresentação?')) {
                      setDirty(false);
                      setMetaVersion((value) => value + 1);
                    }
                  }}
                >
                  Descartar alterações
                </button>
              )}
            </div>
            {dirty && (
              <p className="text-sm text-slate-500">
                Salve ou descarte a apresentação antes de editar as campanhas.
              </p>
            )}
          </form>
          <div className="grid gap-4 sm:grid-cols-2">
            {data.campanhas.map((item) => (
              <article key={item.id} className="campaign-card">
                <Image
                  src={item.imagem}
                  alt={item.imageAlt || item.titulo}
                  width={600}
                  height={400}
                  unoptimized
                  className="!h-44 object-contain"
                />
                <div className="space-y-3 p-4">
                  <div>
                    <h3 className="font-semibold">{item.titulo}</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {PROMOTION_STATUS_LABELS[campaignStatus(item, now)]}
                      {item.regulationKey ? ' · Com regulamento' : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      disabled={busy || dirty}
                      className="btn btn-ghost"
                      onClick={() => setEditor({ item })}
                    >
                      Editar
                    </button>
                    <button
                      disabled={busy || dirty}
                      className="btn btn-ghost"
                      onClick={() => {
                        const form = new FormData();
                        form.set('action', 'update-item');
                        form.set('itemId', item.id);
                        form.set('hidden', String(!item.hidden));
                        void mutate(form);
                      }}
                    >
                      {item.hidden ? 'Habilitar' : 'Desabilitar'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
      {editor && (
        <CampaignEditor
          item={editor.item}
          onClose={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            setMessage('Campanha salva.');
            void load();
          }}
        />
      )}
    </section>
  );
}

'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { CampanhaItem } from '../lib/campaign';
import { toPromotionLocal } from '../lib/promotions';

export default function CampaignEditor({
  item,
  onClose,
  onSaved,
}: {
  item: CampanhaItem | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const dirty = useRef(false);
  const objectUrl = useRef('');
  const [preview, setPreview] = useState(item?.imagem || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const close = () => {
    if (!busy && (!dirty.current || confirm('Descartar as alterações não salvas?'))) onClose();
  };
  useEffect(() => {
    dialog.current?.showModal();
    const protect = (event: BeforeUnloadEvent) => {
      if (dirty.current) event.preventDefault();
    };
    window.addEventListener('beforeunload', protect);
    return () => {
      window.removeEventListener('beforeunload', protect);
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    };
  }, []);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    form.set('publication', submitter?.value === 'published' ? 'published' : 'draft');
    form.set('action', item ? 'update-item' : 'create-item');
    if (item) form.set('itemId', item.id);
    form.set('hidden', String(form.get('enabled') !== 'on'));
    form.set('removeRegulation', String(form.get('removeRegulation') === 'on'));
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/adm/campanha', { method: 'POST', body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Não foi possível salvar a campanha.');
      dirty.current = false;
      onSaved();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : 'Falha de conexão. Seus dados foram mantidos.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      className="promotion-dialog admin-promotions"
      aria-label={item ? 'Editar campanha' : 'Nova campanha'}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <form
        onSubmit={save}
        onChange={() => {
          dirty.current = true;
        }}
      >
        <div className="lightbox-toolbar">
          <h2>{item ? 'Editar campanha' : 'Nova campanha'}</h2>
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={close}>
            Cancelar
          </button>
        </div>
        <fieldset disabled={busy} className="space-y-5 p-5">
          <label className="block text-sm font-semibold">
            Título da campanha
            <input
              autoFocus
              name="itemTitulo"
              required
              maxLength={160}
              defaultValue={item?.titulo}
              className="input mt-1"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-[160px_minmax(0,1fr)]">
            <div className="relative min-h-36 rounded-xl border bg-slate-50">
              {preview && (
                <Image
                  src={preview}
                  alt="Prévia da campanha"
                  fill
                  unoptimized
                  className="object-contain p-2"
                />
              )}
            </div>
            <div className="space-y-3">
              <label className="block text-sm font-semibold">
                Imagem
                <input
                  name="imagem"
                  required={!item}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="mt-2 block w-full text-xs"
                  onChange={(event) => {
                    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
                    const file = event.target.files?.[0];
                    objectUrl.current = file ? URL.createObjectURL(file) : '';
                    setPreview(objectUrl.current || item?.imagem || '');
                  }}
                />
              </label>
              <p className="text-xs text-slate-500">
                JPG, PNG ou WebP, até 5 MB. A arte será exibida inteira.
              </p>
              <label className="block text-sm font-semibold">
                Descrição acessível da imagem
                <textarea
                  name="imageAlt"
                  maxLength={1000}
                  defaultValue={item?.imageAlt}
                  className="input mt-1"
                  rows={2}
                />
              </label>
            </div>
          </div>
          <label className="block text-sm font-semibold">
            Detalhes da campanha
            <textarea
              name="descricao"
              rows={4}
              maxLength={5000}
              defaultValue={item?.descricao}
              className="input mt-1"
            />
          </label>
          <div className="rounded-xl border bg-slate-50 p-4 space-y-3">
            <label className="block text-sm font-semibold">
              Regulamento (opcional)
              <input
                name="regulamento"
                type="file"
                accept="application/pdf"
                className="mt-2 block w-full text-xs"
              />
            </label>
            <p className="text-xs text-slate-500">
              Arquivo PDF de até 30 MB. Um novo arquivo substitui o atual.
            </p>
            {item?.regulationKey && (
              <>
                <a
                  className="promotion-text-link"
                  href={`/api/campanha/${encodeURIComponent(item.id)}/regulamento`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Consultar regulamento atual
                </a>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="removeRegulation" />
                  Remover regulamento atual
                </label>
              </>
            )}
          </div>
          <div className="space-y-3 rounded-xl border p-4">
            <p className="text-sm font-semibold">Exibição · Horário de Brasília</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm">
                Início
                <input
                  type="datetime-local"
                  name="startsAt"
                  defaultValue={toPromotionLocal(item?.startsAt ?? null)}
                  className="input mt-1"
                />
              </label>
              <label className="block text-sm">
                Término
                <input
                  type="datetime-local"
                  name="endsAt"
                  defaultValue={toPromotionLocal(item?.endsAt ?? null)}
                  className="input mt-1"
                />
              </label>
            </div>
            <p className="text-xs text-slate-500">
              Sem datas, a campanha fica disponível enquanto estiver publicada e habilitada.
            </p>
          </div>
          <label className="block text-sm font-semibold">
            Ordem de exibição
            <input
              name="displayOrder"
              type="number"
              min={0}
              max={9999}
              required
              defaultValue={item?.displayOrder ?? 0}
              className="input mt-1"
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input name="enabled" type="checkbox" defaultChecked={!item?.hidden} />
            Habilitado para exibição
          </label>
          {error && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <button type="submit" value="draft" className="btn btn-ghost">
              Salvar como rascunho
            </button>
            <button type="submit" value="published" className="promotion-action">
              {busy ? 'Salvando…' : 'Publicar'}
            </button>
          </div>
        </fieldset>
      </form>
    </dialog>
  );
}

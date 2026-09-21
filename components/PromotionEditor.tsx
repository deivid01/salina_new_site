'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { toPromotionLocal, type Promotion, type PromotionKind } from '../lib/promotions';

export default function PromotionEditor({
  kind,
  item,
  onClose,
  onSaved,
}: {
  kind: PromotionKind;
  item: Promotion | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [preview, setPreview] = useState(item?.imageUrl || '');
  const objectUrl = useRef('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dirty = useRef(false);
  const banner = kind === 'banner';
  const title = `${item ? 'Editar' : 'Novo'} ${banner ? 'banner' : 'destaque'}`;
  const close = () => {
    if (!busy && (!dirty.current || window.confirm('Descartar as alterações não salvas?')))
      onClose();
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
    form.set('action', 'save');
    form.set('kind', kind);
    form.set('enabled', String(form.get('enabled') === 'on'));
    if (item) form.set('id', item.id);
    if (!banner) {
      form.set('ctaLabel', '');
      form.set('ctaUrl', '');
    }
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/adm/promocoes', { method: 'POST', body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Não foi possível salvar.');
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
      aria-labelledby={`editor-${kind}`}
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
        <div className="flex items-center justify-between gap-4 border-b px-5 py-4">
          <h3 id={`editor-${kind}`} className="text-lg font-bold text-primary">
            {title}
          </h3>
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={close}>
            Cancelar
          </button>
        </div>
        <fieldset disabled={busy} className="space-y-5 p-5">
          <div className="grid gap-5 sm:grid-cols-[180px_minmax(0,1fr)]">
            <div className="relative min-h-40 rounded-lg border bg-slate-50">
              {preview ? (
                <Image
                  src={preview}
                  alt="Prévia da imagem selecionada"
                  fill
                  unoptimized
                  className="object-contain p-2"
                />
              ) : (
                <p className="p-5 text-sm text-slate-500">A prévia da imagem aparece aqui.</p>
              )}
            </div>
            <div className="space-y-3">
              <label className="block text-sm font-semibold">
                Imagem {item ? '(substituir)' : ''}
                <input
                  name="image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  required={!item}
                  className="mt-2 block w-full text-xs"
                  onChange={(event) => {
                    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
                    const file = event.target.files?.[0];
                    objectUrl.current = file ? URL.createObjectURL(file) : '';
                    setPreview(objectUrl.current || item?.imageUrl || '');
                  }}
                />
              </label>
              <p className="text-xs text-slate-500">
                JPG, PNG ou WebP, até 5 MB.{' '}
                {banner
                  ? 'Prefira uma arte horizontal (aproximadamente 3:1). A imagem será exibida inteira.'
                  : 'Artes verticais, como as do Clube Salina, são exibidas sem cortes.'}
              </p>
              <label className="block text-sm font-semibold">
                Descrição acessível da imagem
                <textarea
                  name="imageAlt"
                  required
                  maxLength={1000}
                  rows={3}
                  defaultValue={item?.imageAlt}
                  className="input mt-1"
                  aria-describedby={`alt-help-${kind}`}
                />
              </label>
              <p id={`alt-help-${kind}`} className="text-xs text-slate-500">
                Descreva produto, preços e condições presentes na arte para quem usa leitor de tela.
              </p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold">
              Título (opcional)
              <input
                name="title"
                maxLength={160}
                defaultValue={item?.title}
                className="input mt-1"
              />
            </label>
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
          </div>
          <label className="block text-sm font-semibold">
            {banner ? 'Subtítulo' : 'Condições ou observação'} (opcional)
            <textarea
              name="description"
              maxLength={500}
              rows={2}
              defaultValue={item?.description}
              className="input mt-1"
            />
          </label>
          {banner && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold">
                Texto do botão (opcional)
                <input
                  name="ctaLabel"
                  maxLength={60}
                  defaultValue={item?.ctaLabel}
                  className="input mt-1"
                />
              </label>
              <label className="block text-sm font-semibold">
                Destino do botão
                <input
                  name="ctaUrl"
                  maxLength={2048}
                  placeholder="/ofertas ou https://…"
                  defaultValue={item?.ctaUrl}
                  className="input mt-1"
                />
              </label>
            </div>
          )}
          <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-4">
            <p className="mb-3 text-sm font-semibold text-primary">
              Validade · Horário de Brasília
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold">
                Início
                <input
                  name="startsAt"
                  type="datetime-local"
                  defaultValue={toPromotionLocal(item?.startsAt ?? null)}
                  className="input mt-1"
                />
              </label>
              <label className="block text-sm font-semibold">
                Término
                <input
                  name="endsAt"
                  type="datetime-local"
                  defaultValue={toPromotionLocal(item?.endsAt ?? null)}
                  className="input mt-1"
                />
              </label>
            </div>
            <p className="mt-3 text-xs text-slate-600">
              Aparece no início e sai do site no horário de término. Confira se as datas coincidem
              com a validade escrita na arte.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <div className="text-sm font-semibold">
              <label htmlFor={`publication-${kind}`}>Publicação</label>
              <select
                id={`publication-${kind}`}
                name="publication"
                defaultValue={item?.publication ?? 'draft'}
                className="input mt-1"
              >
                <option value="draft">Rascunho</option>
                <option value="published">Publicar conforme a validade</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input name="enabled" type="checkbox" defaultChecked={item?.enabled ?? true} />
              Habilitado para exibição
            </label>
          </div>
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}
          <button type="submit" className="promotion-action w-full">
            {busy ? 'Salvando…' : 'Salvar promoção'}
          </button>
        </fieldset>
      </form>
    </dialog>
  );
}

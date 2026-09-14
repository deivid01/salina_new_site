'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { NewspaperEdition } from '../lib/newspaper';

const formatDate = (date: string) => date.split('-').reverse().join('/');
function today() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
export default function AdminNewspaper() {
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfMsg, setPdfMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [pdfDragging, setPdfDragging] = useState(false);
  const [title, setTitle] = useState('Jornal Semanal');
  const [publicationDate, setPublicationDate] = useState(today);
  const [published, setPublished] = useState(true);
  const [editions, setEditions] = useState<NewspaperEdition[]>([]);
  const [current, setCurrent] = useState<NewspaperEdition | null>(null);
  const [editing, setEditing] = useState<NewspaperEdition | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [listPage, setListPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [listLoading, setListLoading] = useState(true);
  const syncEditions = useCallback(
    (data: {
      editions: NewspaperEdition[];
      current: NewspaperEdition | null;
      hasMore: boolean;
    }) => {
      setEditions(data.editions);
      setCurrent(data.current);
      setHasMore(data.hasMore);
      setListLoading(false);
    },
    [],
  );

  const loadEditions = useCallback(
    async (signal?: AbortSignal) => {
      const response = await fetch(`/api/adm/jornal?page=${listPage}`, {
        cache: 'no-store',
        signal,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Não foi possível consultar as edições.');
      return data;
    },
    [listPage],
  );
  useEffect(() => {
    const controller = new AbortController();
    loadEditions(controller.signal)
      .then(syncEditions)
      .catch((error) => {
        if (!controller.signal.aborted) {
          setPdfMsg({ type: 'err', text: error.message });
          setListLoading(false);
        }
      });
    return () => controller.abort();
  }, [loadEditions, syncEditions]);

  const selectPdf = (file: File | null) => {
    if (
      file &&
      (file.type !== 'application/pdf' ||
        !/\.pdf$/i.test(file.name) ||
        file.size === 0 ||
        file.size > 30 * 1024 * 1024)
    ) {
      setPdfFile(null);
      setPdfMsg({ type: 'err', text: 'Selecione um arquivo .pdf de até 30 MB.' });
      return;
    }
    setPdfFile(file);
    setPdfMsg(null);
  };
  const handlePdfDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setPdfDragging(false);
    selectPdf(event.dataTransfer.files[0] || null);
  };
  const requestMutation = async (
    url: string,
    init: RequestInit,
    success: string,
    done?: () => void,
  ) => {
    setPdfLoading(true);
    setPdfMsg(null);
    try {
      const response = await fetch(url, init);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Não foi possível salvar a edição.');
      done?.();
      setPdfMsg({ type: 'ok', text: success });
      syncEditions(await loadEditions());
    } catch (error) {
      setPdfMsg({
        type: 'err',
        text: error instanceof Error ? error.message : 'Erro de conexão. Tente novamente.',
      });
    } finally {
      setPdfLoading(false);
    }
  };
  const handlePdfUpload = async () => {
    if (!pdfFile) return;
    const form = new FormData();
    form.append('pdf', pdfFile);
    form.append('title', title);
    form.append('publicationDate', publicationDate);
    form.append('published', String(published));
    await requestMutation(
      '/api/adm/upload-pdf',
      { method: 'POST', body: form },
      published ? 'Jornal publicado com sucesso!' : 'Rascunho salvo.',
      () => {
        setPdfFile(null);
        if (pdfInputRef.current) pdfInputRef.current.value = '';
      },
    );
  };
  const editEdition = async (edition: NewspaperEdition) =>
    requestMutation(
      `/api/adm/jornal/${edition.id}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: edition.title,
          publicationDate: edition.publicationDate,
          published: edition.published,
        }),
      },
      'Edição atualizada.',
      () => setEditing(null),
    );
  const removeEdition = async (id: string) =>
    requestMutation(`/api/adm/jornal/${id}`, { method: 'DELETE' }, 'Edição excluída.', () =>
      setDeleteConfirm(null),
    );

  return (
    <section className="rounded-3xl bg-white shadow-sm border border-slate-100 overflow-hidden">
      <div className="flex items-center gap-3 border-b border-slate-100 px-7 py-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#284C97]/10 text-[#284C97]">
          <svg
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
            />
          </svg>
        </div>
        <div>
          <h3 className="font-bold text-slate-800">Atualizar PDF de Ofertas</h3>
          <p className="text-xs text-slate-500">Gerencie as edições do jornal semanal</p>
        </div>
      </div>

      <div className="px-7 py-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="label">
            Título da edição
            <input
              className="input mt-1"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={160}
              required
            />
          </label>
          <label className="label">
            Data de publicação
            <input
              type="date"
              className="input mt-1"
              value={publicationDate}
              onChange={(e) => setPublicationDate(e.target.value)}
              required
            />
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={published}
            onChange={(e) => setPublished(e.target.checked)}
          />
          Publicar ao enviar
        </label>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setPdfDragging(true);
          }}
          onDragLeave={() => setPdfDragging(false)}
          onDrop={handlePdfDrop}
          role="button"
          tabIndex={0}
          aria-label="Selecionar PDF"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              pdfInputRef.current?.click();
            }
          }}
          onClick={() => pdfInputRef.current?.click()}
          className={`cursor-pointer rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all ${
            pdfDragging
              ? 'border-[#284C97] bg-[#284C97]/5'
              : pdfFile
                ? 'border-green-400 bg-green-50'
                : 'border-slate-200 bg-slate-50 hover:border-[#284C97]/40 hover:bg-[#284C97]/5'
          }`}
        >
          <input
            ref={pdfInputRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => {
              selectPdf(e.target.files?.[0] || null);
            }}
          />
          {pdfFile ? (
            <div className="space-y-2">
              <div className="flex items-center justify-center gap-2 text-green-600">
                <svg
                  className="h-8 w-8"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <p className="break-all font-semibold text-green-700 text-sm">{pdfFile.name}</p>
              <p className="text-xs text-slate-500">
                {(pdfFile.size / (1024 * 1024)).toFixed(2)} MB - Clique para trocar
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-center">
                <svg
                  className="h-10 w-10 text-slate-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
                  />
                </svg>
              </div>
              <p className="text-sm font-semibold text-slate-600">
                Arraste o PDF aqui ou clique para selecionar
              </p>
              <p className="text-xs text-slate-400">Somente arquivos .pdf - Máx. 30 MB</p>
            </div>
          )}
        </div>

        {pdfMsg && (
          <div
            role="status"
            className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm ${
              pdfMsg.type === 'ok' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'
            }`}
          >
            {pdfMsg.text}
          </div>
        )}

        <button
          onClick={handlePdfUpload}
          disabled={!pdfFile || pdfLoading || !title.trim() || !publicationDate}
          className="w-full rounded-xl bg-[#284C97] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#284C97]/90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {pdfLoading ? 'Enviando...' : published ? 'Publicar PDF' : 'Salvar rascunho'}
        </button>
        <div className="border-t border-slate-100 pt-5 space-y-4">
          <h4 className="font-bold text-slate-800">Edições do jornal</h4>
          {current && (
            <p className="text-sm text-slate-600">
              Publicada: {current.title} · {formatDate(current.publicationDate)}
            </p>
          )}
          {listLoading ? (
            <p role="status">Carregando edições…</p>
          ) : editions.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhuma edição cadastrada.</p>
          ) : (
            editions.map((edition) => (
              <div key={edition.id} className="rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-semibold text-slate-700">{edition.title}</p>
                    <p className="text-xs text-slate-500">
                      {formatDate(edition.publicationDate)} ·{' '}
                      {edition.published ? 'Publicada' : 'Rascunho / arquivada'} ·{' '}
                      {(edition.byteSize / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                  <a
                    href={edition.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-ghost text-sm"
                  >
                    Ver PDF
                  </a>
                </div>
                {editing?.id === edition.id ? (
                  <form
                    className="space-y-3"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void editEdition(editing);
                    }}
                  >
                    <label className="label block">
                      Título
                      <input
                        className="input"
                        required
                        maxLength={160}
                        value={editing.title}
                        onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                      />
                    </label>
                    <label className="label block">
                      Data
                      <input
                        type="date"
                        className="input"
                        required
                        value={editing.publicationDate}
                        onChange={(e) =>
                          setEditing({ ...editing, publicationDate: e.target.value })
                        }
                      />
                    </label>
                    <div className="flex gap-2">
                      <button className="btn btn-primary text-sm" disabled={pdfLoading}>
                        Salvar metadados
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost text-sm"
                        onClick={() => setEditing(null)}
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <button
                      className="btn btn-ghost text-sm"
                      disabled={pdfLoading}
                      onClick={() => setEditing(edition)}
                    >
                      Editar
                    </button>
                    <button
                      className="btn btn-ghost text-sm"
                      disabled={pdfLoading}
                      onClick={() => editEdition({ ...edition, published: !edition.published })}
                    >
                      {edition.published ? 'Despublicar' : 'Publicar'}
                    </button>
                    {!edition.published && (
                      <button
                        className="btn btn-ghost text-sm"
                        disabled={pdfLoading}
                        onClick={() => setDeleteConfirm(edition.id)}
                      >
                        Excluir
                      </button>
                    )}
                  </div>
                )}
                {deleteConfirm === edition.id && (
                  <div className="text-sm text-red-700 space-y-2" role="alert">
                    <p>Excluir esta edição e seu PDF permanentemente?</p>
                    <div className="flex gap-2">
                      <button
                        className="btn btn-ghost text-sm"
                        disabled={pdfLoading}
                        onClick={() => removeEdition(edition.id)}
                      >
                        Confirmar exclusão
                      </button>
                      <button
                        className="btn btn-ghost text-sm"
                        onClick={() => setDeleteConfirm(null)}
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
          <div className="flex items-center gap-3 text-sm">
            <button
              className="btn btn-ghost"
              disabled={listPage === 1 || listLoading}
              onClick={() => setListPage((page) => page - 1)}
            >
              Anteriores
            </button>
            <span>Página {listPage}</span>
            <button
              className="btn btn-ghost"
              disabled={!hasMore || listLoading}
              onClick={() => setListPage((page) => page + 1)}
            >
              Próximas
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

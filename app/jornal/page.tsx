'use client';
import { useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useCurrentNewspaper } from '../../lib/useCurrentNewspaper';
import NewspaperStatus from '../../components/NewspaperStatus';

const PdfViewer = dynamic(() => import('../../components/PdfViewer'), {
  ssr: false,
  loading: () => <NewspaperStatus loading />,
});

export default function JornalPage() {
  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.2);
  const [fullscreenError, setFullscreenError] = useState('');
  const container = useRef<HTMLDivElement>(null);
  const { edition, loading, error } = useCurrentNewspaper();
  const fullscreen = async () => {
    try {
      setFullscreenError('');
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (container.current?.requestFullscreen) await container.current.requestFullscreen();
      else setFullscreenError('Tela cheia não está disponível neste navegador.');
    } catch {
      setFullscreenError('Não foi possível abrir em tela cheia.');
    }
  };

  return (
    <div ref={container} className="space-y-4 bg-slate-50 fullscreen:overflow-auto">
      <h1 className="text-3xl font-bold">Jornal Semanal</h1>
      {edition && (
        <p className="text-sm text-gray-600">
          {edition.title} · Publicado em {edition.publicationDate.split('-').reverse().join('/')}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          className="btn btn-ghost rounded border px-3 py-1"
          disabled={pageNumber <= 1 || !numPages}
          onClick={() => setPageNumber((page) => Math.max(1, page - 1))}
        >
          ◀ Anterior
        </button>
        <button
          className="btn btn-ghost rounded border px-3 py-1"
          disabled={!numPages || pageNumber >= numPages}
          onClick={() => setPageNumber((page) => Math.min(numPages, page + 1))}
        >
          Próxima ▶
        </button>
        <button
          className="btn btn-ghost rounded border px-3 py-1"
          disabled={!numPages || scale >= 2}
          onClick={() => setScale((value) => Math.min(2, value + 0.1))}
        >
          Zoom +
        </button>
        <button
          className="btn btn-ghost rounded border px-3 py-1"
          disabled={!numPages || scale <= 0.5}
          onClick={() => setScale((value) => Math.max(0.5, value - 0.1))}
        >
          Zoom −
        </button>
        <button className="btn btn-ghost rounded border px-3 py-1" onClick={fullscreen}>
          Tela cheia
        </button>
      </div>
      {fullscreenError && (
        <p role="status" className="text-sm text-gray-600">
          {fullscreenError}
        </p>
      )}
      <div className="flex min-w-0 justify-center">
        {edition ? (
          <PdfViewer
            file={edition.pdfUrl}
            onLoadSuccess={({ numPages }) => setNumPages(numPages)}
            onLoadError={() => setNumPages(0)}
            pageNumber={pageNumber}
            scale={scale}
            fitScale={1.2}
          />
        ) : (
          <NewspaperStatus loading={loading} error={error} />
        )}
      </div>
      {numPages > 0 && (
        <div className="text-center text-sm">
          Página {pageNumber} de {numPages}
        </div>
      )}
    </div>
  );
}

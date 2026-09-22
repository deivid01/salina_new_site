'use client';

import { useEffect, useRef, useState } from 'react';
import { Document, Page } from 'react-pdf';
import { pdfOptions } from '../lib/pdfOptions';
import NewspaperStatus from './NewspaperStatus';

function Preview({ number, onOpen }: { number: number; onOpen: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const resize = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    resize.observe(element);
    const intersection = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: '400px',
    });
    intersection.observe(element);
    return () => {
      resize.disconnect();
      intersection.disconnect();
    };
  }, []);
  return (
    <div ref={root} className="journal-page">
      <button type="button" onClick={onOpen} aria-label={`Ampliar página ${number}`}>
        <div style={{ minHeight: width * 1.2 }}>
          {visible && width > 0 && (
            <Page
              pageNumber={number}
              width={width}
              devicePixelRatio={1}
              renderTextLayer={false}
              renderAnnotationLayer={false}
              loading={<NewspaperStatus loading />}
              error={
                <NewspaperStatus error="Não foi possível exibir esta página. Tente abrir a leitura ampliada." />
              }
            />
          )}
        </div>
        <span className="journal-page-label">
          <span>Página {number}</span>
          <span>Ampliar ↗</span>
        </span>
      </button>
    </div>
  );
}

export default function JournalGallery({ file }: { file: string }) {
  const [pages, setPages] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const [width, setWidth] = useState(0);
  const [locked, setLocked] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!selected || !stage.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, [selected]);
  const move = (offset: number) => {
    setSelected((value) => Math.min(pages, Math.max(1, (value || 1) + offset)));
    setZoom(1);
  };
  if (locked) return <NewspaperStatus error="Este jornal está protegido e não pode ser exibido." />;
  return (
    <Document
      file={file}
      options={pdfOptions}
      loading={<NewspaperStatus loading />}
      error={
        <NewspaperStatus error="Não foi possível carregar o jornal. Tente novamente mais tarde." />
      }
      onPassword={() => setLocked(true)}
      onLoadSuccess={({ numPages }) => setPages(numPages)}
    >
      <div className="journal-gallery">
        {Array.from({ length: pages }, (_, i) => (
          <Preview
            key={i}
            number={i + 1}
            onOpen={() => {
              setSelected(i + 1);
              setZoom(1);
              dialog.current?.showModal();
            }}
          />
        ))}
      </div>
      <dialog
        ref={dialog}
        className="promotion-dialog journal-reader"
        aria-label="Leitura do jornal"
        onClose={() => setSelected(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
        onKeyDown={(event) => {
          if (zoom === 1 && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
            event.preventDefault();
            move(event.key === 'ArrowRight' ? 1 : -1);
          }
        }}
      >
        {selected && (
          <>
            <div className="lightbox-toolbar">
              <h2 aria-live="polite">
                Página {selected} de {pages}
              </h2>
              <button
                className="btn btn-ghost"
                disabled={selected === 1}
                onClick={() => move(-1)}
                aria-label="Página anterior"
              >
                ‹
              </button>
              <button
                className="btn btn-ghost"
                disabled={selected === pages}
                onClick={() => move(1)}
                aria-label="Próxima página"
              >
                ›
              </button>
              <button
                className="btn btn-ghost"
                onClick={() => setZoom(zoom === 1 ? 2 : 1)}
                aria-pressed={zoom > 1}
              >
                {zoom === 1 ? 'Ampliar' : 'Ajustar'}
              </button>
              <button autoFocus className="btn btn-ghost" onClick={() => dialog.current?.close()}>
                Fechar
              </button>
            </div>
            <div
              ref={stage}
              className="journal-reader-stage"
              tabIndex={0}
              aria-label="Página ampliada"
            >
              <Page
                pageNumber={selected}
                width={width * zoom}
                devicePixelRatio={Math.min(window.devicePixelRatio, 2)}
                renderTextLayer
                renderAnnotationLayer
                loading={<NewspaperStatus loading />}
                error={<NewspaperStatus error="Não foi possível exibir esta página do jornal." />}
              />
            </div>
          </>
        )}
      </dialog>
    </Document>
  );
}

'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useState } from 'react';
import { getOfertasPeriodo } from '../../lib/ofertasDate';
import { LINKS } from '../../lib/links';
import { useCurrentNewspaper } from '../../lib/useCurrentNewspaper';
import NewspaperStatus from '../../components/NewspaperStatus';

const PdfViewer = dynamic(() => import('../../components/PdfViewer'), { ssr: false });

export default function OfertasPage() {
  const { inicioSexta, fimQuinta } = getOfertasPeriodo();
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [scale, setScale] = useState<number>(1.05);
  const { edition, loading, error } = useCurrentNewspaper();

  const prev = () => setPageNumber((page) => Math.max(1, page - 1));
  const next = () => setPageNumber((page) => Math.min(numPages || page, page + 1));

  return (
    <div className="space-y-10 pb-10">
      <section className="animate-fade-in-up overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-50 via-white to-gray-50 px-6 py-10 opacity-0 shadow-sm md:px-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-4">
            <span className="inline-flex rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-sm font-medium text-blue-800">
              Ofertas da semana
            </span>
            <div>
              <h1 className="text-4xl font-bold leading-tight text-gray-900 md:text-5xl">
                Ofertas Salina
              </h1>
              <p className="mt-3 text-lg text-gray-600">
                Ofertas válidas de {inicioSexta} a {fimQuinta}. Navegue pelo jornal digital, ajuste
                o zoom e encontre as melhores oportunidades.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <a
              href={LINKS.whatsappOfertas}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary px-6 py-3 text-center"
            >
              Receber no WhatsApp
            </a>
            <Link href="/jornal" className="btn btn-ghost px-6 py-3 text-center">
              Abrir jornal
            </Link>
          </div>
        </div>
      </section>

      <section className="animate-fade-in-up opacity-0" style={{ animationDelay: '100ms' }}>
        <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-gray-100 px-5 py-5 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Jornal digital</h2>
              <p className="text-sm text-gray-600">
                Página {pageNumber} de {numPages || '...'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex">
              <button
                type="button"
                onClick={prev}
                className="btn btn-ghost px-4 py-2"
                aria-label="Página anterior"
                disabled={pageNumber <= 1 || !numPages}
              >
                ←
              </button>
              <button
                type="button"
                onClick={next}
                className="btn btn-ghost px-4 py-2"
                aria-label="Próxima página"
                disabled={!numPages || pageNumber >= numPages}
              >
                →
              </button>
              <button
                type="button"
                onClick={() => setScale((value) => Math.max(0.6, value - 0.1))}
                disabled={!numPages || scale <= 0.6}
                className="btn btn-ghost px-4 py-2"
              >
                Zoom -
              </button>
              <button
                type="button"
                onClick={() => setScale((value) => Math.min(1.6, value + 0.1))}
                disabled={!numPages || scale >= 1.6}
                className="btn btn-primary px-4 py-2"
              >
                Zoom +
              </button>
            </div>
          </div>

          <div className="bg-gradient-to-br from-gray-50 to-blue-50 p-4 md:p-6">
            <div className="flex min-w-0 justify-center">
              {edition ? (
                <PdfViewer
                  file={edition.pdfUrl}
                  onLoadSuccess={({ numPages }) => setNumPages(numPages)}
                  pageNumber={pageNumber}
                  scale={scale}
                  fitScale={1.05}
                  onLoadError={() => setNumPages(0)}
                  renderAnnotationLayer={false}
                  renderTextLayer={false}
                />
              ) : (
                <NewspaperStatus loading={loading} error={error} />
              )}
            </div>
          </div>
        </div>
      </section>

      <section
        className="animate-fade-in-up grid gap-4 opacity-0 md:grid-cols-3"
        style={{ animationDelay: '200ms' }}
      >
        {[
          ['PDF semanal', 'Consulte o jornal atualizado em poucos cliques.', '📄'],
          ['WhatsApp', 'Receba avisos de ofertas direto no celular.', '💬'],
          ['Delivery', 'Compre online e receba em casa com praticidade.', '🚚'],
        ].map(([title, description, icon]) => (
          <div
            key={title}
            className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg"
          >
            <div
              className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-xl"
              aria-hidden="true"
            >
              {icon}
            </div>
            <h3 className="font-semibold text-gray-900">{title}</h3>
            <p className="mt-2 text-sm text-gray-600">{description}</p>
          </div>
        ))}
      </section>
    </div>
  );
}

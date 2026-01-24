"use client";
import { useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { getOfertasPeriodo } from "../../lib/ofertasDate";

pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

export default function OfertasPage() {
  const { inicioSexta, fimQuinta } = getOfertasPeriodo();
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [scale, setScale] = useState<number>(1.1);

  const prev = () => setPageNumber((p) => Math.max(1, p - 1));
  const next = () => setPageNumber((p) => Math.min(numPages, p + 1));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Ofertas</h1>
          <p className="text-lg text-slate-600">Ofertas válidas de {inicioSexta} a {fimQuinta}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={prev} className="btn btn-ghost">◀</button>
          <button onClick={next} className="btn btn-ghost">▶</button>
          <button onClick={() => setScale((s) => s + 0.1)} className="btn btn-ghost">Zoom +</button>
          <button onClick={() => setScale((s) => Math.max(0.5, s - 0.1))} className="btn btn-ghost">Zoom −</button>
        </div>
      </div>

      <div className="card p-4">
        <div className="flex justify-center">
          <Document file="/jornal-semanal.pdf" onLoadSuccess={({ numPages }) => setNumPages(numPages)}>
            <Page pageNumber={pageNumber} scale={scale} renderAnnotationLayer={false} renderTextLayer={false} />
          </Document>
        </div>
        <div className="mt-3 text-center text-sm text-slate-600">Página {pageNumber} de {numPages}</div>
      </div>
    </div>
  );
}

"use client";
import { useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";

pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

export default function JornalPage() {
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [scale, setScale] = useState<number>(1.2);

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Jornal Semanal</h1>
      <p className="text-sm text-gray-600">Adicione seu arquivo em /public/jornal-semanal.pdf</p>

      <div className="flex gap-2">
        <button className="rounded border px-3 py-1" onClick={() => setPageNumber(Math.max(1, pageNumber - 1))}>◀ Prev</button>
        <button className="rounded border px-3 py-1" onClick={() => setPageNumber(Math.min(numPages, pageNumber + 1))}>Next ▶</button>
        <button className="rounded border px-3 py-1" onClick={() => setScale(scale + 0.1)}>Zoom +</button>
        <button className="rounded border px-3 py-1" onClick={() => setScale(Math.max(0.5, scale - 0.1))}>Zoom −</button>
        <button className="rounded border px-3 py-1" onClick={() => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); }}>Fullscreen</button>
      </div>

      <div className="flex justify-center">
        <Document file="/jornal-semanal.pdf" onLoadSuccess={({ numPages }) => setNumPages(numPages)}>
          <Page pageNumber={pageNumber} scale={scale} />
        </Document>
      </div>

      <div className="text-center text-sm">Página {pageNumber} de {numPages}</div>
    </div>
  );
}

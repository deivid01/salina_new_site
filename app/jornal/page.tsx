"use client";
import { useState } from "react";
import dynamic from "next/dynamic";

const PdfViewer = dynamic(() => import("../../components/PdfViewer"), { ssr: false });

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
        <PdfViewer
          file="/jornal-semanal.pdf"
          onLoadSuccess={({ numPages }) => setNumPages(numPages)}
          pageNumber={pageNumber}
          scale={scale}
        />
      </div>

      <div className="text-center text-sm">Página {pageNumber} de {numPages}</div>
    </div>
  );
}

"use client";

import { useEffect } from "react";
import { Document, Page, pdfjs } from "react-pdf";

type PdfViewerProps = {
  file: string;
  pageNumber: number;
  scale: number;
  onLoadSuccess: (info: { numPages: number }) => void;
  renderAnnotationLayer?: boolean;
  renderTextLayer?: boolean;
};

export default function PdfViewer({
  file,
  pageNumber,
  scale,
  onLoadSuccess,
  renderAnnotationLayer,
  renderTextLayer,
}: PdfViewerProps) {
  useEffect(() => {
    pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;
  }, []);

  return (
    <Document file={file} onLoadSuccess={onLoadSuccess}>
      <Page
        pageNumber={pageNumber}
        scale={scale}
        renderAnnotationLayer={renderAnnotationLayer}
        renderTextLayer={renderTextLayer}
      />
    </Document>
  );
}

'use client';

import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import NewspaperStatus from './NewspaperStatus';

const assetBase = `/pdfjs/${pdfjs.version}/`;
pdfjs.GlobalWorkerOptions.workerSrc = `${assetBase}pdf.worker.min.mjs`;
const options = {
  cMapUrl: `${assetBase}cmaps/`,
  cMapPacked: true,
  standardFontDataUrl: `${assetBase}standard_fonts/`,
  wasmUrl: `${assetBase}wasm/`,
  isEvalSupported: false,
};

type PdfViewerProps = {
  file: string;
  pageNumber: number;
  scale: number;
  fitScale?: number;
  onLoadSuccess: (info: { numPages: number }) => void;
  onLoadError?: () => void;
  renderAnnotationLayer?: boolean;
  renderTextLayer?: boolean;
};

class ViewerBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <NewspaperStatus error="Não foi possível exibir o PDF neste navegador." />
    ) : (
      this.props.children
    );
  }
}

function ResponsivePdf({
  file,
  pageNumber,
  scale,
  fitScale = 1,
  onLoadSuccess,
  onLoadError,
  renderAnnotationLayer = false,
  renderTextLayer = false,
}: PdfViewerProps) {
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [naturalWidth, setNaturalWidth] = useState(0);
  const [passwordRequired, setPasswordRequired] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  useEffect(() => {
    if (!container.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  const fail = () => {
    setLoadFailed(true);
    onLoadError?.();
  };
  const pageWidth =
    naturalWidth && width ? Math.min(naturalWidth * fitScale, width) / fitScale : undefined;

  return (
    <div ref={container} className="min-w-0 w-full">
      <div
        className="overflow-x-auto"
        role="region"
        aria-label="Visualização do jornal"
        tabIndex={0}
      >
        <div className="mx-auto w-max min-w-full">
          {passwordRequired ? (
            <NewspaperStatus error="Este PDF exige senha e não pode ser exibido." />
          ) : (
            <Document
              file={file}
              options={options}
              className="flex justify-center"
              loading={<NewspaperStatus loading />}
              error={
                <NewspaperStatus error="Não foi possível carregar o PDF. Tente novamente mais tarde." />
              }
              noData={<NewspaperStatus />}
              onLoadError={fail}
              onSourceError={fail}
              onPassword={() => {
                setPasswordRequired(true);
                onLoadError?.();
              }}
              onLoadSuccess={(info) => {
                setLoadFailed(false);
                onLoadSuccess(info);
              }}
            >
              {!loadFailed && width > 0 && (
                <Page
                  pageNumber={pageNumber}
                  scale={scale}
                  width={pageWidth}
                  onLoadSuccess={(page) => setNaturalWidth(page.originalWidth)}
                  loading={<NewspaperStatus loading />}
                  error={<NewspaperStatus error="Não foi possível exibir esta página do jornal." />}
                  onLoadError={onLoadError}
                  onRenderError={onLoadError}
                  renderAnnotationLayer={renderAnnotationLayer}
                  renderTextLayer={renderTextLayer}
                />
              )}
            </Document>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PdfViewer(props: PdfViewerProps) {
  return (
    <ViewerBoundary key={props.file}>
      <ResponsivePdf {...props} />
    </ViewerBoundary>
  );
}

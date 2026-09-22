'use client';

import Image from 'next/image';
import { useRef, useState, type ReactNode } from 'react';

export default function ImageLightbox({
  src,
  alt,
  title,
  children,
  trigger,
  label,
}: {
  src: string;
  alt: string;
  title: string;
  children?: ReactNode;
  trigger: ReactNode;
  label: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(false);
  return (
    <>
      <button
        type="button"
        className="promotion-offer-open"
        aria-label={label}
        onClick={() => {
          setOpen(true);
          setZoom(false);
          dialog.current?.showModal();
        }}
      >
        {trigger}
      </button>
      <dialog
        ref={dialog}
        className="promotion-dialog image-lightbox"
        aria-label={title}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        {open && (
          <>
            <div className="lightbox-toolbar">
              <h2>{title}</h2>
              <button
                type="button"
                className="btn btn-ghost"
                aria-pressed={zoom}
                onClick={() => setZoom(!zoom)}
              >
                {zoom ? 'Ajustar' : 'Ampliar'}
              </button>
              <button
                autoFocus
                type="button"
                className="btn btn-ghost"
                onClick={() => dialog.current?.close()}
              >
                Fechar
              </button>
            </div>
            <div className="lightbox-art" tabIndex={0} aria-label="Imagem ampliada">
              <Image
                src={src}
                alt={alt}
                width={1600}
                height={2200}
                unoptimized
                className={zoom ? 'lightbox-zoomed' : ''}
              />
            </div>
            {children && <div className="space-y-3 p-5">{children}</div>}
          </>
        )}
      </dialog>
    </>
  );
}

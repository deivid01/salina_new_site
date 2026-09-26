'use client';

import dynamic from 'next/dynamic';
import { useCurrentNewspaper } from '../lib/useCurrentNewspaper';
import NewspaperStatus from './NewspaperStatus';
import type { NewspaperEdition } from '../lib/newspaper';

const JournalGallery = dynamic(() => import('./JournalGallery'), {
  ssr: false,
  loading: () => <NewspaperStatus loading />,
});

export default function WeeklyJournal({
  initialEdition,
  initialError,
}: {
  initialEdition?: NewspaperEdition | null;
  initialError?: string;
}) {
  const { edition, loading, error } = useCurrentNewspaper(initialEdition, initialError);
  return (
    <div className="space-y-5">
      {error ? (
        <NewspaperStatus error={error} />
      ) : edition ? (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">{edition.title}</h2>
              <p className="mt-1 text-sm text-slate-600">
                Publicado em {edition.publicationDate.split('-').reverse().join('/')}
              </p>
            </div>
            <p className="text-sm text-slate-600">Toque em uma página para ampliar.</p>
          </div>
          <JournalGallery key={edition.id} file={edition.pdfUrl} />
        </>
      ) : (
        <NewspaperStatus loading={loading} error={error} />
      )}
    </div>
  );
}

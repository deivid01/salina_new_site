'use client';

import { useEffect, useState } from 'react';
import type { NewspaperEdition } from './newspaper';

export function useCurrentNewspaper() {
  const [edition, setEdition] = useState<NewspaperEdition | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/jornal/atual', { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        if (!response.ok)
          throw new Error('Não foi possível consultar o jornal. Tente novamente mais tarde.');
        return response.json() as Promise<{ edition: NewspaperEdition | null }>;
      })
      .then((data) => setEdition(data.edition))
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);
  return { edition, loading, error };
}

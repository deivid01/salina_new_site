import { currentEdition, mapEdition } from '../lib/server/newspaper';
import { logError } from '../lib/server/errors';
import type { NewspaperEdition } from '../lib/newspaper';
import WeeklyJournal from './WeeklyJournal';

export default async function CurrentWeeklyJournal() {
  let edition: NewspaperEdition | null | undefined;
  let initialError = '';
  try {
    const row = await currentEdition();
    edition = row ? mapEdition(row) : null;
  } catch (error) {
    logError('newspaper.page', error);
    initialError = 'Não foi possível consultar o jornal. Tente novamente mais tarde.';
  }
  return (
    <WeeklyJournal
      key={edition?.updatedAt ?? 'empty'}
      initialEdition={edition}
      initialError={initialError}
    />
  );
}

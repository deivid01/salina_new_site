import 'server-only';
import { CAREER_STORES, type CareerStoreId } from '../careerStores';
import { AppError } from './errors';

const recipients: Record<CareerStoreId, string> = {
  '1': 'rh4@salina.com.br',
  '4': 'rh4@salina.com.br',
  '3': 'rh2@salina.com.br',
  '5': 'rh2@salina.com.br',
  '7': 'rh7@salina.com.br',
};

export function careerRouting(id: unknown) {
  const store = CAREER_STORES.find((item) => item.id === id);
  if (!store) throw new AppError(400, 'Selecione uma unidade válida.', 'INVALID_STORE');
  return { ...store, to: recipients[store.id], cc: 'rh@salina.com.br' };
}

import { z } from 'zod';

export const CAREER_STORES = [
  { id: '1', label: 'Loja 1 - Jardim América - Ibitinga' },
  { id: '4', label: 'Loja 4 - Perimetral - Ibitinga' },
  { id: '3', label: 'Loja 3 - Boracéia' },
  { id: '5', label: 'Loja 5 - Borborema' },
  { id: '7', label: 'Loja 7 - Centenário - Ibitinga' },
] as const;

export type CareerStoreId = (typeof CAREER_STORES)[number]['id'];

export const careerStoreSchema = z
  .string()
  .refine((id) => CAREER_STORES.some((store) => store.id === id), 'Selecione uma unidade.');

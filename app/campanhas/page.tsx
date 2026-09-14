import { notFound, redirect } from 'next/navigation';
import { getCampanhaData } from '../../lib/server/campaign';

export const dynamic = 'force-dynamic';
export default async function CampanhasPage() {
  const { ativa } = await getCampanhaData();
  if (!ativa) notFound();
  redirect('/campanha');
}

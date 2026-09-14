import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { verifyAdminToken } from '../../../lib/adminAuth';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (!(await verifyAdminToken((await cookies()).get('adm_token')?.value))) redirect('/adm');
  return children;
}

import AdminLoginForm from '../../components/AdminLoginForm';
import { getAdminUsers } from '../../lib/adminAuth';

export const dynamic = 'force-dynamic';
export default function AdminLoginPage() {
  return <AdminLoginForm users={getAdminUsers()} />;
}

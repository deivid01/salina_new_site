import AdminDashboard from '../../../components/AdminDashboard';
import { getAppEnvironment } from '../../../lib/server/environment';

export default function DashboardPage() {
  return <AdminDashboard environment={getAppEnvironment()} />;
}

import { Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { useMobilePractice } from '../hooks/useMobilePractice.js';
import DashboardLayout from './DashboardLayout.jsx';
import PublicFooter from '../components/layout/PublicFooter.jsx';
import PublicHeader from '../components/layout/PublicHeader.jsx';

export default function PublicLayout() {
  const { pathname } = useLocation();
  const { isAuthenticated } = useAuth();
  const mobile = useMobilePractice();
  if (!mobile && isAuthenticated && pathname === '/materiales') return <DashboardLayout />;

  return (
    <div className="flex min-h-screen flex-col bg-white text-ink">
      <PublicHeader />
      <main className="flex-1"><Outlet /></main>
      <PublicFooter />
    </div>
  );
}

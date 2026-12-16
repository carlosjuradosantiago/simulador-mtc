import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { BookOpen, FileDown } from 'lucide-react';
import { useMobilePractice } from '../hooks/useMobilePractice.js';
import Topbar from '../components/layout/Topbar.jsx';

export default function DashboardLayout() {
  const { pathname, state } = useLocation();
  const mobile = useMobilePractice();
  const studying = pathname === '/materiales' || (pathname === '/clases' && !state?.courseId);

  return (
    <div className="min-h-screen bg-white">
      <Topbar />
      <main className="pb-[72px] lg:pb-0">
        {!mobile && studying && (
          <nav aria-label="Estudiar" className="mx-auto flex max-w-7xl gap-6 border-b border-line px-6 pt-3 text-sm font-bold text-slate-600">
            <NavLink to="/clases" className="inline-flex min-h-12 items-center gap-2 border-b-2 border-transparent hover:text-brand aria-[current=page]:border-brand aria-[current=page]:text-brand">
              <BookOpen className="h-5 w-5" />Clases
            </NavLink>
            <NavLink to="/materiales" className="inline-flex min-h-12 items-center gap-2 border-b-2 border-transparent hover:text-brand aria-[current=page]:border-brand aria-[current=page]:text-brand">
              <FileDown className="h-5 w-5" />PDF oficiales
            </NavLink>
          </nav>
        )}
        <Outlet />
      </main>
    </div>
  );
}

import { BarChart3, BookOpen, BrainCircuit, ChevronDown, CircleUserRound, Clock3, CreditCard, FileDown, FileText, Home, LogOut, ShieldCheck, UserRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { useMobilePractice } from '../../hooks/useMobilePractice.js';
import { cn } from '../../utils/cn.js';
import { isAdminUser } from '../../utils/admin.js';
import { FULL_EXAM_IS_FREE } from '../../data/examRules.js';
import BrandLogo from './BrandLogo.jsx';

function isActivePath(pathname, search, item) {
  if (item.id === 'home') return pathname === '/dashboard';
  if (item.id === 'training') return pathname.startsWith('/simulacro') && new URLSearchParams(search).get('mode') !== 'exam';
  if (item.id === 'simulator') return pathname.startsWith('/simulacro') && new URLSearchParams(search).get('mode') === 'exam';
  if (item.id === 'learn') return pathname === '/materiales' || (pathname === '/clases' && item.to === '/clases');
  if (item.id === 'progress') return pathname.startsWith('/resultados');
  return false;
}

export default function Topbar() {
  const { user, logout } = useAuth();
  const mobile = useMobilePractice();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const userMenuRef = useRef(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const category = user?.categoryConfirmed ? user?.category : null;
  const adminUser = isAdminUser(user);
  const chooseCategory = (mode) => `/dashboard?chooseCategory=1&practice=${mode}`;
  const navItems = [
    { id: 'home', label: mobile ? 'Inicio' : 'Panel de práctica', icon: Home, to: '/dashboard' },
    ...(mobile ? [{ id: 'training', label: 'Entrenar', icon: BrainCircuit, to: category ? `/simulacro/${category}?mode=adaptive&strategy=adaptive` : chooseCategory('adaptive') }] : []),
    { id: 'simulator', label: 'Simulacro', icon: Clock3, to: category ? `/simulacro/${category}?mode=exam` : chooseCategory('exam') },
    mobile
      ? { id: 'learn', label: 'PDF MTC', mobileLabel: 'PDF', icon: FileDown, to: '/materiales' }
      : { id: 'learn', label: 'Estudiar', icon: BookOpen, to: '/clases' },
    { id: 'progress', label: 'Mi avance', icon: BarChart3, to: '/resultados' },
  ];

  useEffect(() => {
    setUserMenuOpen(false);
  }, [pathname, search]);

  useEffect(() => {
    if (!userMenuOpen) return undefined;

    const closeMenu = (event) => {
      if (event.type === 'keydown' && event.key !== 'Escape') return;
      if (event.type === 'pointerdown' && userMenuRef.current?.contains(event.target)) return;
      setUserMenuOpen(false);
    };

    document.addEventListener('pointerdown', closeMenu);
    document.addEventListener('keydown', closeMenu);
    return () => {
      document.removeEventListener('pointerdown', closeMenu);
      document.removeEventListener('keydown', closeMenu);
    };
  }, [userMenuOpen]);

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-white">
        <div className={cn('mx-auto flex min-h-[72px] max-w-[1440px] items-center gap-4 px-4 sm:px-6 lg:gap-2 lg:px-4 xl:gap-4 xl:px-8', mobile && 'landscape:min-h-14')}>
          <BrandLogo compact to="/" className="md:hidden" />
          <BrandLogo to="/" className="hidden shrink-0 whitespace-nowrap md:inline-flex" />

          <nav aria-label="Navegación principal" className="mx-auto hidden h-[72px] items-stretch gap-1 lg:flex">
            {navItems.map((item) => {
              const active = isActivePath(pathname, search, item);
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap border-b-4 px-2 text-sm font-bold transition xl:min-w-28 xl:gap-2 xl:px-4 xl:text-base ${
                    active ? 'border-brand text-brand' : 'border-transparent text-slate-600 hover:border-blue-200 hover:text-brand'
                  }`}
                >
                  <item.icon className="h-5 w-5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {mobile && (
              <Link to="/clases" aria-label="Clases" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line px-3 font-bold text-ink hover:border-brand hover:bg-blue-50">
                <FileText className="h-5 w-5 text-brand" />Clases
              </Link>
            )}

            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                aria-label={`Abrir menú de ${mobile ? user?.name ?? 'Estudiante' : 'Cuenta'}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 hover:bg-slate-50"
                onClick={() => setUserMenuOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-traffic-yellow text-ink">
                  <CircleUserRound className="h-7 w-7" />
                </span>
                {!mobile && <span className="font-bold">Cuenta</span>}
                <ChevronDown className="hidden h-4 w-4 sm:block" />
              </button>

              {userMenuOpen ? (
                <div className={cn('absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-lg border border-line bg-white py-2 shadow-xl', mobile && 'max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain landscape:max-h-[calc(100dvh-4rem)] landscape:[&>div]:hidden')} role="menu">
                  <div className="border-b border-line px-4 py-3">
                    <p className="truncate font-bold text-ink">{user?.name ?? 'Estudiante'}</p>
                    <p className="truncate text-sm text-slate-500">{user?.email ?? 'Cuenta activa'}</p>
                  </div>
                  <Link to="/perfil" role="menuitem" className="flex min-h-12 items-center gap-3 px-4 font-bold text-slate-700 hover:bg-blue-50 hover:text-brand">
                    <UserRound className="h-5 w-5" />
                    Mi perfil
                  </Link>
                  {!FULL_EXAM_IS_FREE ? <Link to="/mi-suscripcion" role="menuitem" className="flex min-h-12 items-center gap-3 px-4 font-bold text-slate-700 hover:bg-blue-50 hover:text-brand">
                    <CreditCard className="h-5 w-5" />
                    Mi suscripción
                  </Link> : null}
                  {mobile && <Link to="/materiales" role="menuitem" className="flex min-h-12 items-center gap-3 px-4 font-bold text-slate-700 hover:bg-blue-50 hover:text-brand">
                    <FileDown className="h-5 w-5" />
                    PDF oficiales
                  </Link>}
                  {adminUser ? (
                    <>
                      <Link to="/admin" role="menuitem" className="flex min-h-12 items-center gap-3 px-4 font-bold text-slate-700 hover:bg-blue-50 hover:text-brand">
                        <ShieldCheck className="h-5 w-5" />
                        Administración
                      </Link>
                      <Link to="/admin/reclamaciones" role="menuitem" className="flex min-h-12 items-center gap-3 px-4 font-bold text-slate-700 hover:bg-blue-50 hover:text-brand">
                        <FileText className="h-5 w-5" />
                        Reclamaciones
                      </Link>
                    </>
                  ) : null}
                  <button type="button" role="menuitem" className="flex min-h-12 w-full items-center gap-3 px-4 text-left font-bold text-danger hover:bg-red-50" onClick={handleLogout}>
                    <LogOut className="h-5 w-5" />
                    Cerrar sesión
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      <nav aria-label="Navegación móvil" className={cn('fixed inset-x-0 bottom-0 z-40 grid h-[72px] grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden', mobile ? 'z-30 grid-cols-[.8fr_1fr_1.25fr_.75fr_1.2fr] landscape:h-[60px]' : 'grid-cols-4')}>
        {navItems.map((item) => {
          const active = isActivePath(pathname, search, item);
          return (
            <Link
              key={item.id}
              to={item.to}
              aria-current={active ? 'page' : undefined}
              className={`grid min-w-0 place-items-center content-center gap-1 px-1 text-xs font-bold ${
                active ? 'text-brand' : 'text-slate-500'
              }`}
            >
              <item.icon className="h-6 w-6" />
              <span className={mobile ? 'text-center leading-tight max-[360px]:text-[11px]' : 'max-w-full truncate'}>{item.mobileLabel ?? item.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}

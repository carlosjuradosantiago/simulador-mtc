import { CircleUserRound, CreditCard, LogIn, UserPlus } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { useMobilePractice } from '../../hooks/useMobilePractice.js';
import BrandLogo from './BrandLogo.jsx';

const navLinkClass = ({ isActive }) => [
  'inline-flex min-h-11 items-center border-b-2 px-1 text-sm font-bold transition',
  isActive ? 'border-brand text-brand' : 'border-transparent text-slate-600 hover:text-ink',
].join(' ');

export default function PublicHeader() {
  const { isAuthenticated, openAuthModal } = useAuth();
  const mobile = useMobilePractice();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex min-h-16 max-w-[1440px] items-center gap-2 px-2 min-[400px]:gap-3 sm:px-6 md:min-h-[72px] lg:px-8">
        <BrandLogo compact className="md:hidden" />
        <BrandLogo className="hidden md:inline-flex" />

        <nav aria-label="Navegación principal" className="ml-auto hidden items-center gap-5 lg:flex">
          <NavLink to="/" end className={navLinkClass}>Entrenar</NavLink>
          <a href="/metodologia-simulador-mtc" className="inline-flex min-h-11 items-center border-b-2 border-transparent px-1 text-sm font-bold text-slate-600 transition hover:text-ink">Cómo funciona</a>
          <NavLink to="/materiales" className={navLinkClass}>PDF oficiales</NavLink>
          <NavLink to="/planes" className={navLinkClass}>Planes</NavLink>
          <NavLink to="/contacto" className={navLinkClass}>Contacto</NavLink>
        </nav>

        <div className="ml-auto flex items-center gap-2 max-[390px]:gap-1.5 max-[360px]:gap-1 max-[360px]:text-[13px] min-[360px]:max-md:text-sm lg:ml-3">
          <Link
            to="/planes"
            aria-label="Ver planes"
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-line bg-white px-3 font-bold text-brand hover:border-brand hover:bg-blue-50 max-[390px]:px-2 max-[360px]:px-1 lg:hidden"
          >
            <CreditCard className="hidden h-5 w-5 md:block" aria-hidden="true" />
            Planes
          </Link>
          {isAuthenticated ? (
            <Link
              to="/dashboard"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand px-3 font-bold text-white hover:bg-blue-700 sm:px-4"
            >
              <CircleUserRound className="h-5 w-5" aria-hidden="true" />
              {mobile ? 'Mi panel' : 'Ir a entrenar'}
            </Link>
          ) : (
            <>
              <button
                type="button"
                aria-label="Iniciar sesión"
                onClick={() => openAuthModal('login')}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-white px-3 font-bold text-brand hover:border-brand hover:bg-blue-50 max-[390px]:px-2 max-[360px]:px-1 sm:px-4"
              >
                <LogIn className="hidden h-5 w-5 min-[460px]:block" aria-hidden="true" />
                Iniciar sesión
              </button>
              <button
                type="button"
                aria-label="Crear cuenta"
                onClick={() => openAuthModal('register')}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand px-3 font-bold text-white hover:bg-blue-700 max-[390px]:px-2 max-[360px]:px-1 sm:px-4"
              >
                <UserPlus className="hidden h-5 w-5 min-[460px]:block" aria-hidden="true" />
                Crear cuenta
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

import { ArrowRight, Eye, EyeOff, KeyRound, Mail, RefreshCw, ShieldCheck, User, X } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BRAND_NAME } from '../../data/brand.js';
import { fallbackLicenseCategories, getCategoryById } from '../../data/vehicleChoices.js';
import { useAuth } from '../../hooks/useAuth.js';
import { api, getGoogleOAuthUrl } from '../../services/api.js';
import { cn } from '../../utils/cn.js';
import { AUTH_INACTIVITY_NOTICE_KEY } from '../../utils/sessionInactivity.js';
import Button from '../ui/Button.jsx';
import Input from '../ui/Input.jsx';

const AUTH_CALLBACK_ORIGIN_BY_HOST = {
  'simuladormtc.com': 'https://www.simuladormtc.com',
};
const PENDING_GOOGLE_CATEGORY_KEY = 'simulamanejo:pending-google-category';
const VISITOR_KEY = 'simuladormtc:visitorId';
const mobileLayout = window.matchMedia('(width < 48rem)');

function subscribeLayout(onChange) {
  mobileLayout.addEventListener('change', onChange);
  return () => mobileLayout.removeEventListener('change', onChange);
}

function trackAuthEvent(type, metadata) {
  api.trackEvent({
    type,
    visitorId: window.localStorage.getItem(VISITOR_KEY),
    path: window.location.pathname,
    metadata,
  });
}

const titleByMode = {
  login: 'Iniciar sesión',
  register: 'Crear cuenta',
  verify: 'Verifica tu correo',
  resetRequest: 'Recuperar cuenta',
  resetConfirm: 'Crear nueva contraseña',
};

function Feedback({ error, notice }) {
  if (!error && !notice) return null;

  return (
    <p
      role={error ? 'alert' : 'status'}
      className={cn(
        'rounded-lg px-4 py-3 text-base font-bold',
        error ? 'bg-red-50 text-danger' : 'bg-blue-50 text-brand',
      )}
    >
      {error || notice}
    </p>
  );
}

function PasswordInput({ label, ...props }) {
  const [visible, setVisible] = useState(false);

  return (
    <label className="grid min-w-0 gap-2 text-sm font-semibold text-ink">
      <span>{label}</span>
      <span className="relative">
        <input
          {...props}
          type={visible ? 'text' : 'password'}
          className="min-h-12 w-full min-w-0 rounded-lg border border-line bg-white px-4 pr-12 text-base text-ink outline-none transition placeholder:text-slate-400 focus:border-brand focus:ring-4 focus:ring-blue-100"
        />
        <button
          type="button"
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={visible}
          title={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          onClick={() => setVisible((current) => !current)}
          className="absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-brand focus:outline-none focus:ring-2 focus:ring-brand md:h-10 md:w-10"
        >
          {visible ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
        </button>
      </span>
    </label>
  );
}

export default function AuthModal() {
  const mobile = useSyncExternalStore(subscribeLayout, () => mobileLayout.matches);
  const dialogRef = useRef(null);
  const backdropPointerDownRef = useRef(false);
  const authOpenTrackedRef = useRef(false);
  const navigate = useNavigate();
  const {
    authModal,
    closeAuthModal,
    login,
    register,
    verifyEmail,
    resendVerification,
    requestPasswordReset,
    confirmPasswordReset,
  } = useAuth();
  const [mode, setMode] = useState('login');
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ name: '', email: '', password: '', category: '' });
  const [verifyForm, setVerifyForm] = useState({ email: '', code: '' });
  const [resetForm, setResetForm] = useState({ email: '', code: '', password: '', confirmPassword: '' });
  const [pendingCategory, setPendingCategory] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [verificationEmailSent, setVerificationEmailSent] = useState(true);

  useEffect(() => {
    if (!authModal.open) {
      authOpenTrackedRef.current = false;
      return undefined;
    }
    if (!authOpenTrackedRef.current) {
      authOpenTrackedRef.current = true;
      trackAuthEvent('auth_opened', {
        mode: authModal.mode ?? 'login',
        categoryId: Number(authModal.category) || null,
      });
    }
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, [authModal.open]);

  useEffect(() => {
    if (!authModal.open) return;
    const initialCategory = Number(authModal.category) || '';
    setMode(authModal.mode ?? 'login');
    setPendingCategory(initialCategory);
    setRegisterForm((currentForm) => ({ ...currentForm, category: initialCategory }));
    setError('');
    const sessionNotice = window.sessionStorage.getItem(AUTH_INACTIVITY_NOTICE_KEY);
    setNotice(sessionNotice || '');
    if (sessionNotice) window.sessionStorage.removeItem(AUTH_INACTIVITY_NOTICE_KEY);
    setLoading(false);
    setGoogleLoading(false);
    setVerificationEmailSent(true);
    if (authModal.email) {
      setLoginForm((currentForm) => ({ ...currentForm, email: authModal.email }));
      setVerifyForm((currentForm) => ({ ...currentForm, email: authModal.email }));
      setResetForm((currentForm) => ({ ...currentForm, email: authModal.email }));
    }
  }, [authModal.category, authModal.email, authModal.mode, authModal.open]);

  useEffect(() => {
    if (mobile && error) {
      dialogRef.current?.querySelector('[role="alert"]')?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  }, [mobile, error]);

  if (!authModal.open) return null;

  const redirectTo = authModal.redirectTo || '/dashboard';
  const busy = loading || googleLoading;
  const selectedCategory = registerForm.category
    ? getCategoryById(fallbackLicenseCategories, registerForm.category)
    : null;

  const finishAuth = () => {
    closeAuthModal();
    navigate(redirectTo, { replace: true });
  };

  const switchMode = (nextMode) => {
    if (nextMode === 'login' || nextMode === 'register') {
      trackAuthEvent('auth_opened', {
        mode: nextMode,
        categoryId: Number(registerForm.category || authModal.category) || null,
        source: 'mode_switch',
      });
    }
    setMode(nextMode);
    setError('');
    setNotice('');
  };

  const handleGoogleLogin = async () => {
    setError('');
    setNotice('');
    if (mode === 'register' && !registerForm.category) {
      setError('Elige la licencia que vas a preparar.');
      return;
    }
    setGoogleLoading(true);
    if (mode === 'register') {
      window.sessionStorage.setItem(PENDING_GOOGLE_CATEGORY_KEY, String(registerForm.category));
    } else {
      window.sessionStorage.removeItem(PENDING_GOOGLE_CATEGORY_KEY);
    }
    const callbackOrigin = AUTH_CALLBACK_ORIGIN_BY_HOST[window.location.hostname] || window.location.origin;
    const callbackUrl = `${callbackOrigin}/auth/callback?next=${encodeURIComponent(redirectTo)}`;
    try {
      const googleUrl = await getGoogleOAuthUrl({ redirectTo: callbackUrl });
      window.location.assign(googleUrl);
    } catch (oauthError) {
      setGoogleLoading(false);
      setError(oauthError.message || 'No pudimos abrir Google.');
    }
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    const result = await login(loginForm);
    setLoading(false);
    if (!result.ok) {
      if (result.requiresEmailVerification) {
        const email = result.email ?? loginForm.email;
        setVerifyForm({ email, code: '' });
        setVerificationEmailSent(result.emailSent === true);
        setNotice(result.emailSent ? 'Te enviamos un código para validar tu correo.' : result.message);
        setMode('verify');
        return;
      }
      setError(result.message);
      return;
    }
    finishAuth();
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    if (!registerForm.name || !registerForm.email || !registerForm.password || !registerForm.category) {
      setError('Completa los campos obligatorios.');
      return;
    }
    setLoading(true);
    const result = await register(registerForm);
    setLoading(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    if (result.requiresEmailVerification) {
      const email = result.email ?? registerForm.email;
      setPendingCategory(registerForm.category);
      setVerifyForm({ email, code: '' });
      setVerificationEmailSent(result.emailSent === true);
      setNotice(result.message || 'Te enviamos un código para validar tu correo.');
      setMode('verify');
      return;
    }
    trackAuthEvent('registration_completed', {
      categoryId: Number(registerForm.category),
      method: 'password',
    });
    finishAuth();
  };

  const handleVerify = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    const result = await verifyEmail({ ...verifyForm, category: pendingCategory });
    setLoading(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    trackAuthEvent('registration_completed', {
      categoryId: Number(pendingCategory) || null,
      method: 'password',
      emailVerified: true,
    });
    finishAuth();
  };

  const handleResend = async () => {
    setError('');
    setNotice('');
    setLoading(true);
    const result = await resendVerification({ email: verifyForm.email });
    setLoading(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setVerificationEmailSent(true);
    setNotice(result.message);
  };

  const handleResetRequest = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    const result = await requestPasswordReset({ email: resetForm.email });
    setLoading(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    switchMode('resetConfirm');
    setNotice(result.message);
  };

  const handleResetConfirm = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    if (resetForm.password !== resetForm.confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setLoading(true);
    const result = await confirmPasswordReset(resetForm);
    setLoading(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setLoginForm((currentForm) => ({ ...currentForm, email: resetForm.email, password: '' }));
    switchMode('login');
    setNotice(result.message);
  };

  const googleButton = (
    <Button type="button" variant={mobile ? 'primary' : 'secondary'} className="w-full" disabled={busy} onClick={handleGoogleLogin}>
      <Mail className="hidden h-5 w-5 md:block" aria-hidden="true" />
      {googleLoading ? 'Abriendo Google...' : mode === 'register' ? 'Crear con Google' : 'Entrar con Google'}
    </Button>
  );
  const signInButton = (
    <button type="button" className="min-h-11 text-center font-bold text-brand" onClick={() => switchMode('login')}>Ya tengo cuenta</button>
  );
  const terms = (
    <p className="text-sm leading-5 text-slate-600 md:leading-6">
      Al crear tu cuenta, aceptas los <Link className="font-bold text-brand hover:underline" to="/terminos-y-condiciones" target="_blank" rel="noopener noreferrer">Términos y condiciones</Link> y confirmas que leíste la <Link className="font-bold text-brand hover:underline" to="/politica-de-privacidad" target="_blank" rel="noopener noreferrer">Política de privacidad</Link>.
    </p>
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="auth-title"
      onCancel={(event) => {
        event.preventDefault();
        closeAuthModal();
      }}
      onPointerDown={(event) => {
        backdropPointerDownRef.current = event.target === event.currentTarget;
      }}
      onPointerCancel={() => {
        backdropPointerDownRef.current = false;
      }}
      onClick={(event) => {
        const clickedBackdrop = backdropPointerDownRef.current && event.target === event.currentTarget;
        backdropPointerDownRef.current = false;
        if (clickedBackdrop) closeAuthModal();
      }}
      className="m-auto max-h-[94vh] w-[min(94vw,540px)] overflow-y-auto rounded-lg border border-line bg-white p-0 text-ink shadow-2xl max-md:max-h-[94dvh] max-md:overscroll-contain"
    >
      <div className="p-4 md:p-7">
        <div className="mb-3 flex items-start justify-between gap-4 md:mb-6">
          <div>
            <p className="font-bold text-brand max-md:text-sm">{BRAND_NAME}</p>
            <h2 id="auth-title" className="font-display text-2xl font-black md:mt-1 md:text-3xl">{titleByMode[mode]}</h2>
            {mode === 'register' && selectedCategory ? (
              <p className="mt-2 text-base text-slate-600 max-md:hidden">
                Prepararemos todo para {selectedCategory.vehicle}, licencia {selectedCategory.title}.
              </p>
            ) : null}
          </div>
          <button type="button" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" onClick={closeAuthModal} aria-label="Cerrar">
            <X className="h-6 w-6" />
          </button>
        </div>

        {mode === 'login' ? (
          <form className="grid gap-3 max-md:grid-cols-1 max-md:[&>label]:gap-1 md:gap-4" onSubmit={handleLogin}>
            {mobile && googleButton}
            <Input label="Correo" type="email" autoComplete="email" value={loginForm.email} onChange={(event) => setLoginForm({ ...loginForm, email: event.target.value })} required autoFocus={!mobile} />
            <PasswordInput label="Contraseña" autoComplete="current-password" value={loginForm.password} onChange={(event) => setLoginForm({ ...loginForm, password: event.target.value })} required />
            <Feedback error={error} notice={notice} />
            <Button type="submit" variant={mobile ? 'secondary' : 'primary'} size="lg" className="w-full" disabled={busy}>
              {loading ? 'Ingresando...' : 'Entrar'}
              <ArrowRight className="h-5 w-5" />
            </Button>
            {!mobile && googleButton}
            <div className="flex flex-wrap items-center justify-between gap-3 text-base font-bold max-md:gap-1 max-md:text-sm max-md:[&>button]:min-h-11">
              <button type="button" className="text-brand" onClick={() => switchMode('register')}>Crear cuenta</button>
              <button type="button" className="text-slate-500 hover:text-brand" onClick={() => {
                setResetForm((currentForm) => ({ ...currentForm, email: loginForm.email }));
                switchMode('resetRequest');
              }}>
                Olvidé mi contraseña
              </button>
            </div>
          </form>
        ) : null}

        {mode === 'register' ? (
          <form className="grid gap-3 max-md:grid-cols-1 max-md:[&>label]:gap-1 md:gap-4" onSubmit={handleRegister}>
            <label className="grid gap-2 font-bold text-ink max-md:min-w-0 max-md:text-sm">
              ¿Qué licencia vas a sacar?
              <select
                value={registerForm.category}
                onChange={(event) => setRegisterForm({ ...registerForm, category: Number(event.target.value) || '' })}
                className="min-h-12 rounded-lg border border-line bg-white px-4 text-base font-normal focus:border-brand focus:outline-none focus:ring-4 focus:ring-blue-100 max-md:w-full max-md:min-w-0 max-md:px-3"
                required
                autoFocus
              >
                <option value="">Elige tu categoría</option>
                {fallbackLicenseCategories.map((category) => (
                  <option key={category.id} value={category.id}>{category.title} · {category.shortLabel}</option>
                ))}
              </select>
            </label>
            {mobile && (
              <>
                {terms}
                {googleButton}
                {signInButton}
                <p className="border-t border-line pt-3 text-sm font-bold text-slate-600">O crea tu cuenta con correo</p>
              </>
            )}
            <Input label="Tu nombre" autoComplete="name" value={registerForm.name} onChange={(event) => setRegisterForm({ ...registerForm, name: event.target.value })} required />
            <Input label="Tu correo" type="email" autoComplete="email" value={registerForm.email} onChange={(event) => setRegisterForm({ ...registerForm, email: event.target.value })} required />
            <PasswordInput label="Crea una contraseña" autoComplete="new-password" minLength={8} value={registerForm.password} onChange={(event) => setRegisterForm({ ...registerForm, password: event.target.value })} required />
            {!mobile && terms}
            <Feedback error={error} notice={notice} />
            <Button type="submit" variant={mobile ? 'secondary' : 'primary'} size="lg" className="w-full" disabled={busy}>
              {loading ? 'Creando cuenta...' : 'Crear y practicar'}
              <User className="h-5 w-5" />
            </Button>
            {!mobile && googleButton}
            {!mobile && signInButton}
          </form>
        ) : null}

        {mode === 'verify' ? (
          <form className="grid gap-4" onSubmit={handleVerify}>
            <p className="rounded-lg border border-blue-100 bg-blue-50 p-4 text-base leading-6 text-slate-700">
              {verificationEmailSent ? (
                <>Escribe el código de 6 dígitos que enviamos a <strong>{verifyForm.email}</strong>.</>
              ) : (
                <>Tu cuenta fue creada, pero no pudimos enviar el código a <strong>{verifyForm.email}</strong>. Usa “Reenviar código” para intentarlo otra vez.</>
              )}
            </p>
            <Input label="Código de 6 dígitos" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={verifyForm.code} onChange={(event) => setVerifyForm({ ...verifyForm, code: event.target.value.replace(/\D/g, '').slice(0, 6) })} required autoFocus />
            <Feedback error={error} notice={notice} />
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? 'Validando...' : 'Validar y practicar'}
              <ShieldCheck className="h-5 w-5" />
            </Button>
            <Button type="button" variant="secondary" className="w-full" disabled={loading} onClick={handleResend}>
              <RefreshCw className="h-5 w-5" />
              Reenviar código
            </Button>
          </form>
        ) : null}

        {mode === 'resetRequest' ? (
          <form className="grid gap-4" onSubmit={handleResetRequest}>
            <p className="text-base leading-6 text-slate-600">Te enviaremos un código para recuperar tu cuenta.</p>
            <Input label="Correo de tu cuenta" type="email" autoComplete="email" value={resetForm.email} onChange={(event) => setResetForm({ ...resetForm, email: event.target.value })} required autoFocus />
            <Feedback error={error} notice={notice} />
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? 'Enviando...' : 'Enviar código'}
              <Mail className="h-5 w-5" />
            </Button>
            <button type="button" className="min-h-11 text-center font-bold text-brand" onClick={() => switchMode('login')}>Volver</button>
          </form>
        ) : null}

        {mode === 'resetConfirm' ? (
          <form className="grid gap-4" onSubmit={handleResetConfirm}>
            <Input label="Correo" type="email" autoComplete="email" value={resetForm.email} onChange={(event) => setResetForm({ ...resetForm, email: event.target.value })} required />
            <Input label="Código" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={resetForm.code} onChange={(event) => setResetForm({ ...resetForm, code: event.target.value.replace(/\D/g, '').slice(0, 6) })} required />
            <PasswordInput label="Nueva contraseña" autoComplete="new-password" minLength={8} value={resetForm.password} onChange={(event) => setResetForm({ ...resetForm, password: event.target.value })} required />
            <PasswordInput label="Repite la contraseña" autoComplete="new-password" minLength={8} value={resetForm.confirmPassword} onChange={(event) => setResetForm({ ...resetForm, confirmPassword: event.target.value })} required />
            <Feedback error={error} notice={notice} />
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? 'Actualizando...' : 'Guardar contraseña'}
              <KeyRound className="h-5 w-5" />
            </Button>
          </form>
        ) : null}
      </div>
    </dialog>
  );
}

export function getVisitorId() {
  const key = 'simuladormtc:visitorId';
  try {
    const existing = window.localStorage.getItem(key);
    if (existing) return existing;
    const id = globalThis.crypto?.randomUUID?.() ?? 'visitor-' + Date.now() + '-' + Math.random().toString(16).slice(2);
    window.localStorage.setItem(key, id);
    return id;
  } catch {
    return null;
  }
}

// El generador de páginas estáticas incluye esta misma función.
export function entryMetadata(newDocument = false) {
  const key = 'simuladormtc:entry';
  const now = Date.now();
  const route = location.pathname;
  let entryType = 'other';
  if (route === '/') entryType = 'home';
  else if (route.startsWith('/preguntas-mtc/') || route.endsWith('-pregunta-mtc') || route === '/senal-r6-prohibido-voltear-izquierda-mtc') entryType = 'question';
  else if (route === '/preguntas-mtc') entryType = 'directory';
  else if (route.startsWith('/simulador-mtc-')) entryType = 'simulator';
  else if (route.startsWith('/balotario-mtc-')) entryType = 'bank';
  else if (route.startsWith('/practica-invitado/')) entryType = 'guest';
  let entryLayout = window.matchMedia('(width < 48rem)').matches ? 'mobile' : 'desktop';
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    const source = newDocument && document.referrer ? new URL(document.referrer) : null;
    const external = source && source.origin !== location.origin && source.hostname !== 'accounts.google.com';
    const campaign = newDocument && new URLSearchParams(location.search).has('utm_source');
    if (!external && !campaign && saved && now >= saved.time && now - saved.time < 1800000
      && ['home', 'question', 'directory', 'simulator', 'bank', 'guest', 'other'].includes(saved.entryType)
      && ['mobile', 'desktop'].includes(saved.entryLayout)) {
      entryType = saved.entryType;
      entryLayout = saved.entryLayout;
    }
    sessionStorage.setItem(key, JSON.stringify({ time: now, entryType, entryLayout }));
  } catch {
    // La medición es opcional si el navegador bloquea el almacenamiento.
  }
  return { entryType, entryLayout };
}

export function referrerOrigin(value) {
  if (!value) return null;
  try {
    const { protocol, host } = new URL(value);
    return ['https:', 'http:', 'android-app:'].includes(protocol) && host ? protocol + '//' + host + '/' : null;
  } catch {
    return null;
  }
}

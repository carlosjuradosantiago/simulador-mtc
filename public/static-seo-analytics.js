(() => {
    if (location.protocol !== 'https:') return;
    const hostname = location.hostname.toLowerCase();
    const apiBaseUrl = hostname === 'simuladormtc.com' || hostname === 'www.simuladormtc.com'
      ? 'https://wazikdsfacrawhphzltn.supabase.co/functions/v1/api'
      : hostname.endsWith('.vercel.app')
        ? 'https://flrvcaizsjhieuvhqkxh.supabase.co/functions/v1/api'
        : null;
    if (!apiBaseUrl) return;

    const sensitiveParams = new Set(['code', 'access_token', 'refresh_token', 'token']);
    const params = new URLSearchParams(location.search);
    sensitiveParams.forEach((key) => params.delete(key));
    const search = params.toString();
    function entryMetadata(newDocument = false) {
  function pageType(path) {
    if (path === '/') return 'home';
    if (path === '/examen-mtc-preguntas') return 'exam-guide';
    if (path.startsWith('/preguntas-mtc/') || path.endsWith('-pregunta-mtc') || path === '/senal-r6-prohibido-voltear-izquierda-mtc') return 'question';
    if (path === '/preguntas-mtc') return 'directory';
    if (path.startsWith('/simulador-mtc-')) return 'simulator';
    if (path.startsWith('/balotario-mtc-')) return 'bank';
    if (path.startsWith('/practica-invitado/')) return 'guest';
    return 'other';
  }

  const key = 'simuladormtc:entry';
  const now = Date.now();
  const route = location.pathname;
  const sources = ['home', 'question', 'exam-guide', 'directory', 'simulator', 'bank'];
  const metadata = {
    entryType: pageType(route),
    entryLayout: window.matchMedia('(width < 48rem)').matches ? 'mobile' : 'desktop',
  };
  const practice = metadata.entryType === 'guest' || route.startsWith('/simulacro/');
  try {
    const source = newDocument && document.referrer ? new URL(document.referrer) : null;
    const external = source && source.origin !== location.origin && source.hostname !== 'accounts.google.com';
    const campaign = newDocument && new URLSearchParams(location.search).has('utm_source');
    if (practice && source?.origin === location.origin) {
      const from = pageType(source.pathname);
      if (sources.includes(from)) metadata.practiceSource = from;
    }
    const saved = JSON.parse(sessionStorage.getItem(key));
    if (!external && !campaign && saved && now >= saved.time && now - saved.time < 1800000
      && [...sources, 'guest', 'other'].includes(saved.entryType)
      && ['mobile', 'desktop'].includes(saved.entryLayout)) {
      metadata.entryType = saved.entryType;
      metadata.entryLayout = saved.entryLayout;
      if (practice && !newDocument && sources.includes(saved.practiceSource)) {
        metadata.practiceSource = saved.practiceSource;
      }
    }
    sessionStorage.setItem(key, JSON.stringify({ time: now, ...metadata }));
  } catch {
    // La medición es opcional si el navegador bloquea el almacenamiento.
  }
  return metadata;
}
    function referrerOrigin(value) {
  if (!value) return null;
  try {
    const { protocol, host } = new URL(value);
    return ['https:', 'http:', 'android-app:'].includes(protocol) && host ? protocol + '//' + host + '/' : null;
  } catch {
    return null;
  }
}
    function getVisitorId() {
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

    fetch(apiBaseUrl + '/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({
        type: 'page_view',
        visitorId: getVisitorId(),
        path: location.pathname + (search ? '?' + search : ''),
        title: document.title,
        referrer: referrerOrigin(document.referrer),
        metadata: entryMetadata(true),
      }),
      credentials: 'omit',
      keepalive: true,
    }).catch(() => {});
  })();

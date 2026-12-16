import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../../services/api.js';
import { entryMetadata, getVisitorId, referrerOrigin } from '../../utils/analytics.js';

const SENSITIVE_PARAMS = new Set(['code', 'access_token', 'refresh_token', 'token']);

function scrubSearch(search) {
  const params = new URLSearchParams(search);
  SENSITIVE_PARAMS.forEach((key) => params.delete(key));
  const nextSearch = params.toString();
  return nextSearch ? `?${nextSearch}` : '';
}

export default function PageViewTracker() {
  const location = useLocation();
  const previous = useRef(null);

  useEffect(() => {
    const path = `${location.pathname}${scrubSearch(location.search)}`;
    if (previous.current === path) return;
    const first = previous.current === null;
    previous.current = path;
    api.trackEvent({
      type: 'page_view',
      visitorId: getVisitorId(),
      path,
      title: document.title,
      referrer: first ? referrerOrigin(document.referrer) : window.location.origin + '/',
      metadata: entryMetadata(first),
    });
  }, [location.pathname, location.search]);

  return null;
}

import { useEffect, useState, useSyncExternalStore } from 'react';
import { latestPractice, PRACTICE_CHANGE } from '../utils/practiceDraft.js';

export const MOBILE_PRACTICE_QUERY = '(width < 48rem), (orientation: landscape) and (pointer: coarse) and (max-height: 500px) and (max-width: 1023px)';

export function isMobilePractice() {
  return window.matchMedia(MOBILE_PRACTICE_QUERY).matches;
}

function subscribe(onChange) {
  const query = window.matchMedia(MOBILE_PRACTICE_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

export function useMobilePractice() {
  return useSyncExternalStore(subscribe, isMobilePractice, () => false);
}

export function usePracticeResume(userId) {
  const mobile = useMobilePractice();
  const [, refresh] = useState(0);
  useEffect(() => {
    if (!mobile || !userId) return undefined;
    const update = () => refresh((version) => version + 1);
    window.addEventListener(PRACTICE_CHANGE, update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener(PRACTICE_CHANGE, update);
      window.removeEventListener('storage', update);
    };
  }, [mobile, userId]);
  return mobile ? latestPractice(userId) : null;
}

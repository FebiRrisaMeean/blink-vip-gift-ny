import {useSyncExternalStore} from 'react';

const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
const read = () => preference.matches;
function subscribe(callback) {
  preference.addEventListener('change', callback);
  return () => preference.removeEventListener('change', callback);
}

export function useReducedMotion() {
  return useSyncExternalStore(subscribe, read);
}

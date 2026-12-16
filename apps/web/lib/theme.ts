import { useSyncExternalStore } from 'react';
import { store } from './store';

/* The theme lives on <html data-theme> so CSS and the view transition see it at once. */
export type Theme = 'light' | 'dark';

const listeners = new Set<() => void>();

export const getTheme = (): Theme =>
  document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';

export function setTheme(next: Theme) {
  document.documentElement.dataset.theme = next;
  store.set('reflex-theme', next);
  listeners.forEach((notify) => notify());
}

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
};

export const useTheme = () => useSyncExternalStore(subscribe, getTheme, (): Theme => 'light');

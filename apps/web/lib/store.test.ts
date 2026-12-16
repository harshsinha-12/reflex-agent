import { afterEach, describe, expect, it, vi } from 'vitest';
import { store } from './store';

afterEach(() => vi.unstubAllGlobals());

describe('store', () => {
  it('reads back what it wrote', () => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
    });

    store.set('reflex-theme', 'dark');

    expect(store.get('reflex-theme')).toBe('dark');
  });

  it('carries on when storage is blocked', () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked });

    expect(() => store.set('reflex-theme', 'dark')).not.toThrow();
    expect(store.get('reflex-theme')).toBeNull();
  });
});

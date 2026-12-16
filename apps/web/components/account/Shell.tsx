'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Segmented } from '@/components/ui/Segmented';
import { setTheme, useTheme } from '@/lib/theme';

const THEMES = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const;

/* Header and column shared by the account pages. */
export function Shell({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <main className="w-page">
      <header className="w-top">
        <Link className="brand" href="/">
          <i aria-hidden="true" />
          reflex
        </Link>
        <Segmented label="Theme" options={THEMES} value={theme} onChange={setTheme} />
      </header>
      {children}
    </main>
  );
}

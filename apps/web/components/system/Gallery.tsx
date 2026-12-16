'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Segmented';
import { setTheme, useTheme } from '@/lib/theme';
import { Foundations } from './Foundations';
import { Controls } from './Controls';
import { Feedback } from './Feedback';
import { Voice } from './Voice';

const THEMES = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const;

/* Every token and component in one place, in both themes. */
export function Gallery() {
  const theme = useTheme();
  const [clicks, setClicks] = useState(0);

  return (
    <main className="system">
      <div className="system-top">
        <Link className="brand" href="/">
          <i aria-hidden="true" />
          reflex
        </Link>
        <Segmented label="Theme" options={THEMES} value={theme} onChange={setTheme} />
      </div>
      <h1>Design system</h1>

      <Foundations theme={theme} />

      <section aria-labelledby="buttons">
        <h2 id="buttons">Buttons</h2>
        <div className="specimens centered">
          <Button onClick={() => setClicks((n) => n + 1)}>Primary</Button>
          <Button variant="accent">Accent</Button>
          <Button variant="ghost">Ghost</Button>
          <Button size="small">Small</Button>
          <Button variant="ghost" size="small">
            Small ghost
          </Button>
          <Button disabled>Disabled</Button>
        </div>
        <p className="sr-only" role="status">
          {clicks ? `Primary pressed ${clicks} times` : ''}
        </p>
      </section>

      <Controls />
      <Voice />
      <Feedback />
    </main>
  );
}

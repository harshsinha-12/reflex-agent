'use client';

import { useEffect, useState } from 'react';
import type { Theme } from '@/lib/theme';

const COLOURS = [
  'paper',
  'surface',
  'ink',
  'ink-2',
  'ink-3',
  'line',
  'orange',
  'orange-deep',
  'on-orange',
  'brass',
  'ok',
  'warn',
  'bad',
];
const TYPE = [
  { token: 'fs-display', name: 'Display', sample: 'Think it. Done.', serif: true },
  { token: 'fs-title', name: 'Title', sample: 'Nothing saved yet.', serif: true },
  { token: 'fs-heading', name: 'Heading', sample: 'You approve changes', weight: 560 },
  { token: 'fs-body', name: 'Body', sample: 'Only what a task needs goes to the model.' },
  { token: 'fs-small', name: 'Small', sample: 'Moved 9 files and checked each one.' },
  { token: 'fs-caption', name: 'Caption', sample: 'Review before it runs' },
];
const SPACE = [1, 2, 3, 4, 5, 6, 7, 8];
const RADII = ['xs', 'sm', 'md', 'lg', 'xl', 'pill'];

/* Values are read from the live stylesheet, so this page cannot drift from tokens.css. */
export function Foundations({ theme }: { theme: Theme }) {
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    const style = getComputedStyle(document.documentElement);
    const names = [
      ...COLOURS,
      ...SPACE.map((n) => `space-${n}`),
      ...RADII.map((n) => `radius-${n}`),
    ];
    setValues(
      Object.fromEntries(names.map((name) => [name, style.getPropertyValue(`--${name}`).trim()])),
    );
  }, [theme]);

  return (
    <>
      <section aria-labelledby="colour">
        <h2 id="colour">Colour</h2>
        <ul className="swatches">
          {COLOURS.map((name) => (
            <li key={name}>
              <i style={{ background: `var(--${name})` }} />
              <b>{name}</b>
              <span>{values[name]?.toUpperCase()}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="type">
        <h2 id="type">Type</h2>
        {TYPE.map((row) => (
          <div className="type-row" key={row.token}>
            <p>
              {row.name}
              <span>{row.serif ? 'Instrument Serif' : 'Geist'}</span>
            </p>
            <p
              style={{
                font: `${row.weight ?? 400} var(--${row.token})/1.2 var(--${row.serif ? 'serif' : 'sans'})`,
              }}
            >
              {row.sample}
            </p>
          </div>
        ))}
      </section>

      <section aria-labelledby="shape">
        <h2 id="shape">Space and shape</h2>
        <div className="specimens">
          {SPACE.map((n) => (
            <figure key={n}>
              <i className="bar" style={{ width: `var(--space-${n})` }} />
              <figcaption>{values[`space-${n}`]}</figcaption>
            </figure>
          ))}
        </div>
        <div className="specimens">
          {RADII.map((name) => (
            <figure key={name}>
              <i className="corner" style={{ borderRadius: `var(--radius-${name})` }} />
              <figcaption>
                {name} {values[`radius-${name}`]}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}

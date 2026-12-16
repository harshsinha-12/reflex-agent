'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { heroVisibility } from '@/lib/lamp-stage';
import { MiniLamp } from './lamp/MiniLamp';

/* Solid paper, so the sky never shows through. A hairline appears once you scroll, and the mini lamp when the big one leaves view. */
export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const heroVisible = useSyncExternalStore(
    heroVisibility.subscribe,
    heroVisibility.get,
    () => true,
  );

  useEffect(() => {
    const frost = () => setScrolled(scrollY > 12);
    addEventListener('scroll', frost, { passive: true });
    frost();
    return () => removeEventListener('scroll', frost);
  }, []);

  return (
    <header
      className={`nav${scrolled ? ' scrolled' : ''}${heroVisible ? '' : ' show-lamp'}`}
      id="nav"
    >
      <a className="brand" href="#top">
        <i aria-hidden="true" />
        reflex
      </a>
      <nav aria-label="Sections">
        <a href="#demo">How it works</a>
        <a href="#pricing">Pricing</a>
        <a href="#questions">Questions</a>
      </nav>
      <div className="nav-end">
        <MiniLamp />
        <button type="button" className="btn primary small" data-access="free">
          Get early access
        </button>
      </div>
    </header>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Page not found - Reflex' };

/* Styled from base.css: a stylesheet imported here would be preloaded on every page. */
export default function NotFound() {
  return (
    <main className="wrap lost">
      <h1>Nothing here.</h1>
      <p>The link may be old, or have a typo.</p>
      <Link className="btn primary" href="/">
        Back to Reflex
      </Link>
    </main>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import '@/styles/account.css';

export const metadata: Metadata = { title: 'Page not found - Reflex' };

export default function NotFound() {
  return (
    <main className="w-page">
      <div className="w-card w-stack">
        <h1>Nothing here.</h1>
        <p>The link may be old, or have a typo.</p>
        <Link className="btn primary" href="/">Back to Reflex</Link>
      </div>
    </main>
  );
}

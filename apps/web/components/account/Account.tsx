'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Meter } from '@/components/ui/Meter';
import { Notice } from '@/components/ui/Notice';
import { Row, Rows } from '@/components/ui/Row';
import { Segmented } from '@/components/ui/Segmented';
import { Shell } from './Shell';

const PREVIEW = [
  { value: 'used', label: 'In use' },
  { value: 'new', label: 'New' },
  { value: 'error', label: 'Load error' },
] as const;
type Preview = (typeof PREVIEW)[number]['value'];

const MACS = [
  { name: 'MacBook Air', detail: 'Last used today' },
  { name: 'Mac mini', detail: 'Last used 3 weeks ago' },
];

/* Sample data throughout. Billing, invoices and cancellation arrive with payments. */
export function Account() {
  const [preview, setPreview] = useState<Preview>('used');
  const [macs, setMacs] = useState(MACS);
  const [deleted, setDeleted] = useState(false);
  const [exported, setExported] = useState(false);
  const confirm = useRef<HTMLDialogElement>(null);

  if (deleted) {
    return (
      <Shell>
        <div className="w-card w-stack" role="status">
          <h1>Account deleted.</h1>
          <p className="w-small">This is a prototype, so nothing was deleted.</p>
          <Button variant="ghost" onClick={() => setDeleted(false)}>
            Go back
          </Button>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="w-preview">
        <span>Prototype with sample data</span>
        <Segmented label="Preview state" options={PREVIEW} value={preview} onChange={setPreview} />
      </div>
      <h1>Your account</h1>

      <section aria-labelledby="who">
        <h2 id="who">Plan</h2>
        <Rows>
          <Row title="you@example.com" detail="Signed in with an email link">
            <Link className="btn ghost small" href="/signin">
              Sign out
            </Link>
          </Row>
          <Row
            title="Pro"
            detail="Early access. Billing is not set up yet, so you are not charged."
          />
        </Rows>
      </section>

      <section aria-labelledby="usage">
        <h2 id="usage">Usage</h2>
        {preview === 'used' && (
          <>
            <Meter label="This month" value={120} max={500} unit="tasks" />
            <p className="w-small">Sample numbers. Usage limits are not set yet.</p>
          </>
        )}
        {preview === 'new' && (
          <EmptyState
            title="Nothing used yet"
            action={
              <Link className="btn primary small" href="/mac#talk">
                See how to talk to Reflex
              </Link>
            }
          >
            Your first task shows up here.
          </EmptyState>
        )}
        {preview === 'error' && (
          <Notice
            tone="error"
            title="Couldn't load your usage"
            action={
              <Button size="small" variant="ghost" onClick={() => setPreview('used')}>
                Try again
              </Button>
            }
          >
            Your tasks are not affected.
          </Notice>
        )}
      </section>

      <section aria-labelledby="macs">
        <h2 id="macs">Your Macs</h2>
        {preview === 'new' || !macs.length ? (
          <EmptyState title="No Macs connected">
            Open Reflex on a Mac and sign in with this email.
          </EmptyState>
        ) : (
          <Rows>
            {macs.map((mac) => (
              <Row key={mac.name} title={mac.name} detail={mac.detail}>
                <Button
                  size="small"
                  variant="ghost"
                  aria-label={`Sign out ${mac.name}`}
                  onClick={() => setMacs((all) => all.filter((m) => m !== mac))}
                >
                  Sign out
                </Button>
              </Row>
            ))}
          </Rows>
        )}
      </section>

      <section aria-labelledby="data">
        <h2 id="data">Your data</h2>
        <Rows>
          <Row
            title="Download my data"
            detail={
              exported
                ? 'We would email you a file. Nothing was sent from this prototype.'
                : 'Your account and usage. Screen and audio are never stored.'
            }
          >
            <Button
              size="small"
              variant="ghost"
              disabled={exported}
              onClick={() => setExported(true)}
            >
              {exported ? 'Requested' : 'Request'}
            </Button>
          </Row>
          <Row
            title="Delete account"
            detail="Removes your account and usage. History on your Mac stays there."
          >
            <Button size="small" variant="ghost" onClick={() => confirm.current?.showModal()}>
              Delete
            </Button>
          </Row>
        </Rows>
      </section>

      <dialog ref={confirm} aria-labelledby="confirm-title">
        <h2 id="confirm-title">Delete your account?</h2>
        <p>This can&apos;t be undone.</p>
        <div className="w-actions">
          <Button variant="ghost" onClick={() => confirm.current?.close()}>
            Keep it
          </Button>
          <Button
            onClick={() => {
              confirm.current?.close();
              setDeleted(true);
            }}
          >
            Delete account
          </Button>
        </div>
      </dialog>
    </Shell>
  );
}

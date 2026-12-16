'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { Shell } from './Shell';

/* One field signs you in or signs you up: we email a link, so there is no password to lose. */
export function SignIn() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [step, setStep] = useState<'ask' | 'sent' | 'expired'>('ask');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    setError(ok ? '' : "That doesn't look like an email address. Check for a typo.");
    if (ok) setStep('sent');
  };

  return (
    <Shell>
      <div className="w-card">
        {step === 'sent' ? (
          <div className="w-stack" role="status">
            <h1>Check your email.</h1>
            <p>
              We sent a sign-in link to <b>{email.trim()}</b>. It works once, for 15 minutes.
            </p>
            <p className="w-small">This is a prototype, so nothing was sent.</p>
            <Button variant="ghost" onClick={() => setStep('ask')}>
              Use another email
            </Button>
            <button type="button" className="w-link" onClick={() => setStep('expired')}>
              See an expired link
            </button>
          </div>
        ) : (
          <form className="w-stack" noValidate onSubmit={submit}>
            <h1>Sign in to Reflex.</h1>
            {step === 'expired' && (
              <Notice tone="warn" title="That link has expired">
                Send yourself a new one.
              </Notice>
            )}
            <Field
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={error || undefined}
            />
            <Button type="submit">Email me a link</Button>
            <p className="w-small">
              You need an account for Pro only. With your own API key, Reflex runs without one.
            </p>
          </form>
        )}
      </div>
    </Shell>
  );
}

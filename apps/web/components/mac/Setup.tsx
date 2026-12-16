'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { Row, Rows } from '@/components/ui/Row';
import { Segmented } from '@/components/ui/Segmented';
import { Status } from '@/components/ui/Status';
import type { Go } from './screens';
import { Window } from './Window';

export function Install({ go }: { go: Go }) {
  return (
    <Window
      title="Reflex"
      size="narrow"
      footer={<Button onClick={() => go('permissions')}>Open Reflex</Button>}
    >
      <div className="m-install">
        <span className="m-icon" aria-hidden="true">
          <i />
        </span>
        <span className="m-arrow" aria-hidden="true" />
        <span className="m-folder" aria-hidden="true" />
      </div>
      <h2>Drag Reflex to Applications.</h2>
    </Window>
  );
}

const PERMISSIONS = [
  { key: 'mic', title: 'Microphone', why: 'Hears you while you hold to talk', optional: true },
  { key: 'screen', title: 'Screen Recording', why: 'Sees the window you are working in' },
  { key: 'access', title: 'Accessibility', why: 'Clicks and types for you' },
] as const;

export function Permissions({ go }: { go: Go }) {
  const [allowed, setAllowed] = useState<string[]>([]);
  const ready = PERMISSIONS.every((p) => 'optional' in p || allowed.includes(p.key));

  return (
    <Window
      title="Set up Reflex"
      footer={
        <Button disabled={!ready} onClick={() => go('model')}>
          Continue
        </Button>
      }
    >
      <h2>Three permissions.</h2>
      <p className="m-lede">macOS asks you for each one. You can turn them off later.</p>
      <Rows label="Permissions">
        {PERMISSIONS.map((p) => (
          <Row
            key={p.key}
            title={p.title}
            detail={'optional' in p ? `${p.why}. Skip it to type instead.` : p.why}
          >
            {allowed.includes(p.key) ? (
              <Status kind="verified" label="Allowed" />
            ) : (
              <Button
                size="small"
                variant="ghost"
                aria-label={`Allow ${p.title}`}
                onClick={() => setAllowed((all) => [...all, p.key])}
              >
                Allow
              </Button>
            )}
          </Row>
        ))}
      </Rows>
    </Window>
  );
}

const PLANS = [
  { value: 'key', label: 'My API key' },
  { value: 'pro', label: 'Pro' },
] as const;
const PROVIDERS = [
  { value: 'openai', label: 'OpenAI' },
  { value: 'gemini', label: 'Gemini' },
] as const;

export function Model({ go }: { go: Go }) {
  const [plan, setPlan] = useState<'key' | 'pro'>('key');
  const [provider, setProvider] = useState<'gemini' | 'openai'>('openai');
  const [key, setKey] = useState('');

  return (
    <Window
      title="Set up Reflex"
      footer={
        <Button type="submit" form="m-model">
          {plan === 'key' ? 'Save and start' : 'Sign in'}
        </Button>
      }
    >
      <h2>Which model?</h2>
      <Segmented label="How to run models" options={PLANS} value={plan} onChange={setPlan} />
      <form
        id="m-model"
        className="m-form"
        onSubmit={(e) => {
          e.preventDefault();
          go('talk');
        }}
      >
        {plan === 'key' ? (
          <>
            <Segmented
              label="Provider"
              options={PROVIDERS}
              value={provider}
              onChange={setProvider}
            />
            <Field
              label="API key"
              type="password"
              autoComplete="off"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="Paste your key"
            />
            <p className="m-small">
              Kept in your Keychain. Requests go straight from this Mac to your provider.
            </p>
          </>
        ) : (
          <Notice title="Models included">
            Requests go through our servers. Screen and audio are never stored there.
          </Notice>
        )}
      </form>
    </Window>
  );
}

'use client';

import { useState } from 'react';
import { Field } from '@/components/ui/Field';
import { Row, Rows } from '@/components/ui/Row';
import { Segmented } from '@/components/ui/Segmented';
import { Switch } from '@/components/ui/Switch';

const APPROVALS = [
  { value: 'every', label: 'Every change' },
  { value: 'risky', label: 'Risky only' },
] as const;

export function Controls() {
  const [sounds, setSounds] = useState(true);
  const [login, setLogin] = useState(false);
  const [approvals, setApprovals] = useState<'every' | 'risky'>('every');
  const [email, setEmail] = useState('harsh@');

  return (
    <section aria-labelledby="controls">
      <h2 id="controls">Controls</h2>
      <div className="two">
        <Rows label="Settings">
          <Row title="Sounds" detail="A click when Reflex starts listening">
            <Switch label="Sounds" checked={sounds} onChange={setSounds} />
          </Row>
          <Row title="Open at login">
            <Switch label="Open at login" checked={login} onChange={setLogin} />
          </Row>
          <Row title="Screen Recording" detail="Turned on in System Settings">
            <Switch label="Screen Recording" checked disabled onChange={() => {}} />
          </Row>
        </Rows>
        <div className="stack">
          <Segmented
            label="Ask before"
            options={APPROVALS}
            value={approvals}
            onChange={setApprovals}
          />
          <Field
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={
              /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? undefined : 'Add the part after the @.'
            }
          />
          <p>
            Stop a task with <kbd className="kbd">esc</kbd>.
          </p>
        </div>
      </div>
    </section>
  );
}

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Meter } from '@/components/ui/Meter';
import { Notice } from '@/components/ui/Notice';
import { Row, Rows } from '@/components/ui/Row';
import { Status, STATUS, type StatusKind } from '@/components/ui/Status';

export function Feedback() {
  const [tries, setTries] = useState(0);

  return (
    <>
      <section aria-labelledby="status">
        <h2 id="status">Status</h2>
        <div className="specimens">
          {(Object.keys(STATUS) as StatusKind[]).map((kind) => (
            <Status key={kind} kind={kind} />
          ))}
        </div>
        <Rows label="Recent tasks">
          <Row title="Tidy my Downloads" detail="Moved 9 files">
            <Status kind="verified" />
          </Row>
          <Row title="Why is this test failing?" detail="Stopped before the tests ran">
            <Status kind="cancelled" />
          </Row>
          <Row
            title="Send the weekly note"
            detail="Sent, but no confirmation came back. It will not be sent again."
          >
            <Status kind="unknown" />
          </Row>
        </Rows>
      </section>

      <section aria-labelledby="notices">
        <h2 id="notices">Notices</h2>
        <div className="stack">
          <Notice title="Nothing was changed">You chose Not now.</Notice>
          <Notice
            tone="warn"
            title="Reflex can't see your screen"
            action={
              <Button size="small" variant="ghost">
                Open settings
              </Button>
            }
          >
            Allow Screen Recording in System Settings.
          </Notice>
          <Notice
            tone="error"
            title="Couldn't reach your provider"
            action={
              <Button size="small" variant="ghost" onClick={() => setTries((n) => n + 1)}>
                Try again
              </Button>
            }
          >
            {tries
              ? 'Still no answer. Check your API key.'
              : 'Check your connection, then try again.'}
          </Notice>
        </div>
      </section>

      <section aria-labelledby="usage">
        <h2 id="usage">Usage</h2>
        <div className="two">
          <Meter label="This month" value={120} max={500} unit="tasks" />
          <Meter label="Near the limit" value={430} max={500} unit="tasks" />
        </div>
        <p className="note-line">Sample numbers. Usage limits are not set yet.</p>
      </section>

      <section aria-labelledby="empty">
        <h2 id="empty">Empty state</h2>
        <EmptyState title="No skills yet" action={<Button size="small">Try a task</Button>}>
          Finish a task, then save it. You review it before it runs.
        </EmptyState>
      </section>
    </>
  );
}

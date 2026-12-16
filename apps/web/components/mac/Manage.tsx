'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Notice } from '@/components/ui/Notice';
import { Row, Rows } from '@/components/ui/Row';
import { Segmented } from '@/components/ui/Segmented';
import { Status, type StatusKind } from '@/components/ui/Status';
import { Switch } from '@/components/ui/Switch';
import type { Go } from './screens';
import { Window } from './Window';

const HISTORY: { title: string; detail: string; kind: StatusKind }[] = [
  { title: 'Tidy my Downloads', detail: 'Today, 9:38. Moved 9 files.', kind: 'verified' },
  {
    title: 'Send the notes from Tuesday',
    detail: 'Today, 9:05. No confirmation came back, so it was not sent again.',
    kind: 'unknown',
  },
  {
    title: 'Why is this test failing?',
    detail: 'Yesterday. Stopped before the tests ran.',
    kind: 'cancelled',
  },
  {
    title: 'Book the meeting room',
    detail: 'Monday. The page asked you to sign in.',
    kind: 'failed',
  },
];

export function History({ go }: { go: Go }) {
  const [cleared, setCleared] = useState(false);
  return (
    <Window
      title="History"
      size="wide"
      footer={
        !cleared && (
          <>
            <p className="m-small">Screen and audio are never saved.</p>
            <Button size="small" variant="ghost" onClick={() => setCleared(true)}>
              Delete history
            </Button>
          </>
        )
      }
    >
      {cleared ? (
        <EmptyState
          title="No tasks yet"
          action={
            <Button size="small" onClick={() => go('talk')}>
              Talk to Reflex
            </Button>
          }
        >
          Hold option and space, then say what you need.
        </EmptyState>
      ) : (
        <Rows label="Past tasks">
          {HISTORY.map((item) => (
            <Row key={item.title} title={item.title} detail={item.detail}>
              <Status kind={item.kind} />
            </Row>
          ))}
        </Rows>
      )}
    </Window>
  );
}

export function Skills({ go }: { go: Go }) {
  const [tidy, setTidy] = useState(true);
  return (
    <Window title="Skills" size="wide">
      <Rows label="Skills">
        <Row title="Tidy Downloads" detail="Say: tidy my Downloads. Ran 6 times.">
          <Switch label="Tidy Downloads" checked={tidy} onChange={setTidy} />
        </Row>
        <Row title="Explain a failing test" detail="New. Off until you review it.">
          <Button size="small" variant="ghost" onClick={() => go('review')}>
            Review
          </Button>
        </Row>
        <Row title="Send the weekly note" detail="Paused. The mail window changed.">
          <Button size="small" variant="ghost" onClick={() => go('review')}>
            Check it
          </Button>
        </Row>
      </Rows>
    </Window>
  );
}

export function Review({ go }: { go: Go }) {
  return (
    <Window
      title="Review a skill"
      footer={
        <>
          <Button variant="ghost" size="small" onClick={() => go('skills')}>
            Delete
          </Button>
          <Button size="small" onClick={() => go('skills')}>
            Turn on
          </Button>
        </>
      }
    >
      <h2>Explain a failing test</h2>
      <Rows label="What it does">
        <Row title="Open the project" detail="Uses the folder you name" />
        <Row title="Run the tests" detail="Asks first: npm test">
          <Status kind="waiting" label="Asks" />
        </Row>
        <Row title="Read the error next to the code" detail="Read only" />
      </Rows>
      <p className="m-small">
        Before each run it checks the project and permissions. If something changed, it stops and
        plans again.
      </p>
    </Window>
  );
}

const ASK = [
  { value: 'every', label: 'Every change' },
  { value: 'risky', label: 'Risky only' },
] as const;
const KEEP = [
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
  { value: '0', label: 'Never' },
] as const;

export function Settings({ go }: { go: Go }) {
  const [ask, setAsk] = useState<'every' | 'risky'>('every');
  const [keep, setKeep] = useState<'7' | '30' | '0'>('30');
  const [login, setLogin] = useState(true);
  const [mail, setMail] = useState(false);
  const [finder, setFinder] = useState(true);

  return (
    <Window title="Settings" size="wide">
      <h3>Talking</h3>
      <Rows>
        <Row title="Hold to talk" detail="Anywhere on your Mac">
          <span>
            <kbd className="kbd">⌥</kbd> <kbd className="kbd">space</kbd>
          </span>
        </Row>
        <Row title="Stop" detail="Only while a task is running">
          <kbd className="kbd">esc</kbd>
        </Row>
        <Row title="Open at login">
          <Switch label="Open at login" checked={login} onChange={setLogin} />
        </Row>
      </Rows>
      <h3>Approvals</h3>
      <Segmented label="Ask before" options={ASK} value={ask} onChange={setAsk} />
      <p className="m-small">
        Sends, purchases, permanent deletes and password changes always ask.
      </p>
      <h3>Apps Reflex may use</h3>
      <Rows>
        <Row title="Finder">
          <Switch label="Finder" checked={finder} onChange={setFinder} />
        </Row>
        <Row title="Mail" detail="Off until you turn it on">
          <Switch label="Mail" checked={mail} onChange={setMail} />
        </Row>
      </Rows>
      <h3>Model and data</h3>
      <Rows>
        <Row title="OpenAI, with your key" detail="Kept in your Keychain">
          <Button size="small" variant="ghost" onClick={() => go('model')}>
            Change
          </Button>
        </Row>
      </Rows>
      <p className="m-small">Keep history for</p>
      <Segmented label="Keep history for" options={KEEP} value={keep} onChange={setKeep} />
    </Window>
  );
}

export function Problems({ go }: { go: Go }) {
  return (
    <Window title="Reflex needs you" size="wide">
      <Notice
        tone="warn"
        title="Reflex can't see your screen"
        action={
          <Button size="small" variant="ghost" onClick={() => go('permissions')}>
            Open settings
          </Button>
        }
      >
        Screen Recording was turned off.
      </Notice>
      <Notice
        tone="error"
        title="Your key was rejected"
        action={
          <Button size="small" variant="ghost" onClick={() => go('model')}>
            Update key
          </Button>
        }
      >
        OpenAI did not accept it. Nothing was run.
      </Notice>
      <Notice
        tone="error"
        title="You're offline"
        action={
          <Button size="small" variant="ghost" onClick={() => go('talk')}>
            Try again
          </Button>
        }
      >
        Connect to the internet, then ask again.
      </Notice>
      <Notice
        title="Stopped to ask"
        action={
          <Button size="small" variant="ghost" onClick={() => go('working')}>
            See the task
          </Button>
        }
      >
        The button moved since Reflex looked. It will look again before clicking.
      </Notice>
    </Window>
  );
}

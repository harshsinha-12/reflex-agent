'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Approval } from '@/components/ui/Approval';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Row, Rows } from '@/components/ui/Row';
import { Status } from '@/components/ui/Status';
import { Steps, type Step } from '@/components/ui/Steps';
import { TalkBar } from '@/components/ui/TalkBar';
import type { Go, ScreenId } from './screens';
import { Window } from './Window';

export function Menu({ go }: { go: Go }) {
  return (
    <nav className="m-dropdown" aria-label="Reflex menu">
      <p>
        <b>Ready</b>
        <span>
          Hold <kbd className="kbd">⌥</kbd> <kbd className="kbd">space</kbd> to talk
        </span>
      </p>
      <ul>
        <li>
          <button type="button" onClick={() => go('talk')}>
            Talk
          </button>
        </li>
        <li>
          <button type="button" onClick={() => go('history')}>
            History
          </button>
        </li>
        <li>
          <button type="button" onClick={() => go('skills')}>
            Skills
          </button>
        </li>
        <li>
          <button type="button" onClick={() => go('settings')}>
            Settings
          </button>
        </li>
      </ul>
    </nav>
  );
}

const PHRASE = 'Tidy my Downloads.';

export function Talk({ go }: { go: Go }) {
  const [held, setHeld] = useState(false);
  const [words, setWords] = useState(0);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');
  const all = PHRASE.split(' ');

  useEffect(() => {
    if (!held || words >= all.length) return;
    const id = setTimeout(() => setWords((n) => n + 1), 260);
    return () => clearTimeout(id);
  }, [held, words, all.length]);

  const release = () => {
    if (!held) return;
    setHeld(false);
    if (words >= all.length) go('working', true);
    else setWords(0);
  };

  const run = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim()) go('working', true);
  };

  return (
    <div className="m-overlay">
      <TalkBar
        said={words ? all.slice(0, words).join(' ') : 'Say something.'}
        hint={
          held
            ? words >= all.length
              ? 'Let go to run'
              : 'Listening, keep holding'
            : 'Hold to talk'
        }
        listening={held}
        held={held}
        running={false}
        onPress={() => {
          setWords(0);
          setHeld(true);
        }}
        onRelease={release}
        onBareClick={() => go('working', true)}
        onStop={() => go('stopped')}
      />
      {typing ? (
        <form className="m-type" onSubmit={run}>
          <Field
            label="What should Reflex do?"
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoFocus
          />
          <Button size="small" type="submit">
            Run
          </Button>
        </form>
      ) : (
        <button type="button" className="m-link" onClick={() => setTyping(true)}>
          Type instead
        </button>
      )}
    </div>
  );
}

const plan = (planning: Step['state'], moving: Step['state'], moved: string): Step[] => [
  { id: 1, title: 'Look in Downloads', detail: '9 loose files', state: 'done' },
  { id: 2, title: 'Plan the moves', detail: 'by type, nothing gets deleted', state: planning },
  { id: 3, title: 'Move the files', detail: moved, state: moving },
];

const StopButton = ({ onClick }: { onClick: () => void }) => (
  <button type="button" className="stop" onClick={onClick}>
    Stop <kbd>esc</kbd>
  </button>
);

/* A screen reached by using the prototype moves on by itself. One picked from the list stays. */
function useNext(go: Go, next: ScreenId, live: boolean) {
  useEffect(() => {
    if (!live) return;
    const id = setTimeout(() => go(next, true), 2600);
    return () => clearTimeout(id);
  }, [go, next, live]);
}

export function Working({ go, live }: { go: Go; live: boolean }) {
  useNext(go, 'approve', live);
  return (
    <aside className="m-task" aria-label="Current task">
      <header>
        <h2>Tidy my Downloads</h2>
        <Status kind="running" />
      </header>
      <Steps steps={plan('now', 'next', 'after you approve')} />
      <footer>
        <p className="m-small">Reflex can see Finder only.</p>
        <StopButton onClick={() => go('unchanged')} />
      </footer>
    </aside>
  );
}

export function Approve({ go }: { go: Go }) {
  return (
    <aside className="m-task" aria-label="Current task">
      <header>
        <h2>Tidy my Downloads</h2>
        <Status kind="waiting" />
      </header>
      <Steps steps={plan('done', 'next', 'needs your approval')} />
      <Approval
        question="Move 9 files into 3 folders?"
        changes={[
          'invoice-oct.pdf to Receipts',
          'IMG_2041.heic to Photos',
          'setup.dmg to Installers',
          'and 6 more',
        ]}
        onAnswer={(yes) => go(yes ? 'moving' : 'unchanged', yes)}
      />
      <footer>
        <p className="m-small">Click or press a key. Voice can&apos;t approve.</p>
        <StopButton onClick={() => go('unchanged')} />
      </footer>
    </aside>
  );
}

export function Moving({ go, live }: { go: Go; live: boolean }) {
  useNext(go, 'done', live);
  return (
    <aside className="m-task" aria-label="Current task">
      <header>
        <h2>Tidy my Downloads</h2>
        <Status kind="running" />
      </header>
      <Steps steps={plan('done', 'now', '4 of 9')} />
      <footer>
        <p className="m-small">Hold to talk and say stop, or press esc.</p>
        <StopButton onClick={() => go('stopped')} />
      </footer>
    </aside>
  );
}

/* Stopped after approval: say exactly what already ran. */
export function Stopped({ go }: { go: Go }) {
  return (
    <aside className="m-task" aria-label="Current task">
      <header>
        <h2>Tidy my Downloads</h2>
        <Status kind="cancelled" />
      </header>
      <Steps steps={plan('done', 'halted', '4 of 9 had already moved')} />
      <p>Nothing else will run.</p>
      <Rows label="Already done">
        <Row title="4 files moved" detail="They stay where they are until you say so">
          <Button size="small" variant="ghost" onClick={() => go('history')}>
            Show them
          </Button>
        </Row>
      </Rows>
    </aside>
  );
}

/* Declined, or stopped before approval. */
export function Unchanged({ go }: { go: Go }) {
  return (
    <aside className="m-task" aria-label="Current task">
      <header>
        <h2>Tidy my Downloads</h2>
        <Status kind="cancelled" />
      </header>
      <p>Nothing was changed. All 9 files are where they were.</p>
      <footer>
        <Button size="small" variant="ghost" onClick={() => go('talk')}>
          Ask again
        </Button>
      </footer>
    </aside>
  );
}

export function Send() {
  const [sent, setSent] = useState<boolean | null>(null);
  return (
    <Window
      title="Before sending"
      footer={
        <p className="m-small">
          Sends, purchases, permanent deletes and password changes always ask.
        </p>
      }
    >
      {sent === null ? (
        <Approval question="Send this email to 2 people?" confirmLabel="Send" onAnswer={setSent}>
          <dl className="m-mail">
            <dt>To</dt>
            <dd>priya@example.com, sam@example.com</dd>
            <dt>Subject</dt>
            <dd>Notes from Tuesday</dd>
            <dt>Message</dt>
            <dd>Here are the notes we agreed to share. Tell me if I missed anything.</dd>
          </dl>
          <p className="m-warn">This can&apos;t be undone.</p>
        </Approval>
      ) : (
        <div className="m-sent" role="status">
          <Status kind={sent ? 'verified' : 'cancelled'} label={sent ? 'Sent' : 'Not sent'} />
          <p>{sent ? 'It is in your Sent folder.' : 'Nothing left your Mac.'}</p>
        </div>
      )}
    </Window>
  );
}

export function Done({ go }: { go: Go }) {
  const [saved, setSaved] = useState(false);
  return (
    <aside className="m-task" aria-label="Current task">
      <header>
        <h2>Tidy my Downloads</h2>
        <Status kind="verified" />
      </header>
      <p>Moved 9 files and checked each one. Nothing was deleted.</p>
      <footer>
        <Button size="small" variant="ghost" disabled={saved} onClick={() => setSaved(true)}>
          {saved ? 'Saved' : 'Save as skill'}
        </Button>
        {saved && (
          <button type="button" className="m-link" onClick={() => go('review')}>
            Review it
          </button>
        )}
      </footer>
    </aside>
  );
}

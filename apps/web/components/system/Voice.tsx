'use client';

import { useState } from 'react';
import { Approval } from '@/components/ui/Approval';
import { Steps, type Step } from '@/components/ui/Steps';
import { TalkBar } from '@/components/ui/TalkBar';

const STEPS: Step[] = [
  { id: 1, title: 'Look in Downloads', detail: '9 loose files', state: 'done' },
  { id: 2, title: 'Move the files', detail: '4 of 9', state: 'now' },
  { id: 3, title: 'Check each one landed', detail: 'not run', state: 'halted' },
];

/* The product's own pieces: what you hold to talk, what you watch, what you approve. */
export function Voice() {
  const [held, setHeld] = useState(false);
  const [answer, setAnswer] = useState('');

  return (
    <section aria-labelledby="voice">
      <h2 id="voice">Voice and tasks</h2>
      <div className="stack">
        <TalkBar
          said={held ? 'Tidy my Downloads.' : 'Say something.'}
          hint={held ? 'Let go to run' : 'Hold to talk'}
          listening={held}
          held={held}
          running
          onPress={() => setHeld(true)}
          onRelease={() => setHeld(false)}
          onBareClick={() => setAnswer('Ran a command')}
          onStop={() => setAnswer('Stopped')}
        />
        <div className="two">
          <div className="panel">
            <Steps steps={STEPS} />
          </div>
          <div className="panel">
            <Approval
              question="Move 9 files into 3 folders?"
              changes={['invoice-oct.pdf to Receipts', 'IMG_2041.heic to Photos', 'and 7 more']}
              onAnswer={(yes) => setAnswer(yes ? 'Approved' : 'Not approved')}
            />
            <p role="status">{answer}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

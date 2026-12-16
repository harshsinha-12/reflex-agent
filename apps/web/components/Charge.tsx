'use client';

import { useState } from 'react';
import { playBlinds, playEnvelope, playStop } from '@/lib/sounds';

export function Charge() {
  const [sent, setSent] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [closed, setClosed] = useState(false);

  return (
    <section className="charge wrap" aria-labelledby="charge-title">
      <h2 id="charge-title">You stay in charge.</h2>
      <div className="things">
        <article>
          <button
            type="button"
            className="thing envelope"
            id="envelope"
            aria-pressed={sent}
            aria-label={
              sent ? 'Envelope opened. Seal it again' : 'Sealed envelope. Approve sending it'
            }
            onClick={() => {
              playEnvelope(!sent);
              setSent(!sent);
            }}
          >
            <svg viewBox="0 0 200 150" aria-hidden="true">
              <g className="letter">
                <rect x="50" y="30" width="100" height="80" rx="4" />
                <path d="M62 48h70M62 62h76M62 76h48" />
              </g>
              <path className="back" d="M30 58h140v82H30Z" />
              <path className="front" d="M30 58l70 48 70-48v82H30Z" />
              <path className="flap" d="M30 58h140l-70 50Z" />
              <g className="seal">
                <circle cx="100" cy="102" r="17" />
                <path d="M93 102l5 5 10-11" />
              </g>
            </svg>
            <span className="tag">{sent ? 'You said yes.' : 'Send?'}</span>
          </button>
          <h3>Asks before anything permanent</h3>
          <p>Sending, buying, deleting. You say yes first.</p>
        </article>
        <article>
          <button
            type="button"
            className="thing esc"
            id="escDemo"
            aria-pressed={stopped}
            aria-label={
              stopped ? 'Task stopped. Start it again' : 'Escape key. Stop the moving task'
            }
            onClick={() => {
              playStop(stopped);
              setStopped(!stopped);
            }}
          >
            <span className="runner" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
            <span className="keycap" aria-hidden="true">
              esc
            </span>
          </button>
          <h3>Stop means stop</h3>
          <p>One key halts the task and tells you what already ran.</p>
        </article>
        <article>
          <button
            type="button"
            className="thing blinds"
            id="blinds"
            aria-pressed={closed}
            aria-label={closed ? 'Blinds closed. Open them' : 'Window blinds. Close them'}
            onClick={() => {
              playBlinds(!closed);
              setClosed(!closed);
            }}
          >
            <span className="peek" aria-hidden="true">
              <i />
              <i />
            </span>
            <span className="slats" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
            <span className="cord" aria-hidden="true" />
          </button>
          <h3>Your screen stays yours</h3>
          <p>
            Screen and audio are never stored on our servers. A model gets only what the task needs.
          </p>
        </article>
      </div>
    </section>
  );
}

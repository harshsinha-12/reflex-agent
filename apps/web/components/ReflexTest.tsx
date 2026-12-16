'use client';

import { useEffect, useRef, useState } from 'react';
import { playKey } from '@/lib/sounds';
import { FootLamp } from './lamp/FootLamp';

const KEYS = ['r', 'e', 'f', 'l', 'e', 'x'];
type Test =
  | { state: 'idle' }
  | { state: 'armed'; index: number }
  | { state: 'lit'; index: number; at: number };

/* The visitor's reaction time. Ours is deliberately not stated. */
export function ReflexTest() {
  const [message, setMessage] = useState('Press start, then hit the key that lights up.');
  const [lit, setLit] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [down, setDown] = useState<string | null>(null);
  const test = useRef<Test>({ state: 'idle' });
  const timer = useRef(0);

  const end = (text: string) => {
    clearTimeout(timer.current);
    test.current = { state: 'idle' };
    setLit(null);
    setBusy(false);
    setMessage(text);
  };

  const press = (letter: string, index = KEYS.indexOf(letter)) => {
    const current = test.current;
    playKey(index, current.state === 'lit' && letter === KEYS[current.index]);
    if (current.state === 'armed') return end('Too soon. Press start and try again.');
    if (current.state !== 'lit') return;
    if (letter !== KEYS[current.index]) return setMessage('Not that one. The orange one.');
    end(`Yours: ${Math.round(performance.now() - current.at)} ms. Ours: not measured yet.`);
  };

  const begin = () => {
    const index = Math.floor(Math.random() * KEYS.length);
    test.current = { state: 'armed', index };
    setBusy(true);
    setMessage('Wait for it...');
    timer.current = window.setTimeout(
      () => {
        test.current = { state: 'lit', index, at: performance.now() };
        setLit(index);
        setMessage(`Now! Hit ${KEYS[index].toUpperCase()}.`);
      },
      1200 + Math.random() * 2200,
    );
  };

  useEffect(() => {
    let release = 0;
    const onKey = (e: KeyboardEvent) => {
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.repeat ||
        (e.target as Element).closest?.('input')
      )
        return;
      const letter = e.key.toLowerCase();
      if (!KEYS.includes(letter)) return;
      setDown(letter);
      release = window.setTimeout(() => setDown(null), 140);
      press(letter);
    };
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('keydown', onKey);
      clearTimeout(release);
      clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- press() only reads the ref and calls state setters
  }, []);

  return (
    <>
      <div className="wrap reflex-test">
        <h2 id="foot-title">How fast are yours?</h2>
        <p id="testOut" role="status">
          {message}
        </p>
        <button
          type="button"
          className="btn primary"
          id="startTest"
          disabled={busy}
          onClick={begin}
        >
          Test your reflex
        </button>
      </div>
      <div className="wrap foot-scene">
        <div className="foot-mug" aria-hidden="true">
          <svg viewBox="0 0 90 120">
            <g className="steam">
              <path d="M32 46c-10-12 8-16 0-30" />
              <path d="M50 50c-10-12 8-18 0-34" />
            </g>
            <path className="handle" d="M62 70c24-2 24 32-2 32" />
            <path className="body" d="M14 58h50v46c0 9-7 14-15 14H29c-8 0-15-5-15-14Z" />
            <path className="band" d="M14 76h50v12H14Z" />
          </svg>
        </div>
        <div className="keys" id="keys">
          {KEYS.map((letter, i) => (
            <button
              key={i}
              type="button"
              data-key={letter}
              className={
                [lit === i && 'lit', down === letter && 'down'].filter(Boolean).join(' ') ||
                undefined
              }
              onPointerDown={() => press(letter, i)}
              onClick={(e) => {
                if (e.detail === 0) press(letter, i);
              }}
            >
              {letter.toUpperCase()}
            </button>
          ))}
        </div>
        <FootLamp />
      </div>
    </>
  );
}

'use client';

import { Fragment, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { reducedMotion } from '@/lib/motion';
import { DemoStage } from './DemoStage';
import { ORDER, TASKS } from './tasks';
import { useVoiceDemo } from './useVoiceDemo';

const isPressKey = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter';

function Clock() {
  const [time, setTime] = useState('9:41');
  useEffect(() => setTime(new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })), []);
  return <span id="clock">{time}</span>;
}

export function Demo() {
  const demo = useVoiceDemo();
  const approveRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (demo.approval) approveRef.current?.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
  }, [demo.approval]);

  return (
    <section className="demo wrap" id="demo" aria-labelledby="demo-title">
      <div className="sec-head">
        <h2 id="demo-title">Say it once.<br />See every step.</h2>
        <p>A scripted concept. It doesn&apos;t use your mic or touch your Mac.</p>
      </div>

      <div className="chips" role="group" aria-label="Pick a command to try">
        <span className="try" aria-hidden="true">Try saying</span>
        {ORDER.map((key) => (
          <button key={key} type="button" data-task={key} aria-pressed={demo.pressed === key} className={demo.cued === key ? 'cue' : undefined} onClick={() => demo.start(key)}>
            &ldquo;{TASKS[key].phrase}&rdquo;
          </button>
        ))}
      </div>

      <div className="voice" ref={demo.voiceRef}>
        <div className="talk" role="group" aria-label="Talk to Reflex">
          <button
            type="button"
            className={demo.held ? 'mic down' : 'mic'}
            id="mic"
            aria-labelledby="micLabel"
            onPointerDown={(e) => {
              if (e.button) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              demo.micDown();
            }}
            onPointerUp={demo.micUp}
            onPointerCancel={demo.micUp}
            onLostPointerCapture={demo.micUp}
            onBlur={demo.micUp}
            onKeyDown={(e) => {
              if (!isPressKey(e)) return;
              e.preventDefault();
              if (!e.repeat) demo.micDown();
            }}
            onKeyUp={(e) => {
              if (!isPressKey(e)) return;
              e.preventDefault();
              demo.micUp();
            }}
            onContextMenu={(e) => e.preventDefault()}
            // Screen readers send a bare click with nothing to hold, so run the next phrase.
            onClick={(e) => { if (e.detail === 0) demo.heardNext(); }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5" /></svg>
          </button>
          <p id="said">{demo.said}</p>
          <div className="hearing">
            <span className={demo.listening ? 'wave on' : 'wave'} id="wave" aria-hidden="true">
              {Array.from({ length: 9 }, (_, i) => <i key={i} />)}
            </span>
            <span id="micLabel">{demo.micLabel}</span>
          </div>
          <button type="button" className="stop" id="stop" disabled={!demo.running} onClick={demo.stop}>Stop <kbd>esc</kbd></button>
        </div>

        <div className="mac">
          <div className="menubar" aria-hidden="true">
            <span className="app" id="mbApp">{demo.app}</span><span>File</span><span>Edit</span><span>View</span>
            <span className="grow" />
            <span className={demo.status.live ? 'mb-reflex live' : 'mb-reflex'} id="mbState"><i /><b>{demo.status.label}</b></span>
            <Clock />
          </div>
          <div className={demo.view.task === 'night' && demo.scene.on ? 'desktop warm' : 'desktop'}>
            <div className="stage" id="stage" aria-hidden="true">
              {/* A new key per run resets the scene instead of animating the old one backwards. */}
              <Fragment key={demo.view.id}>
                <DemoStage task={demo.view.task} scene={demo.scene} />
              </Fragment>
            </div>
            <div className="panel">
              <ol className="steps" id="steps">
                {demo.steps.map((step) => (
                  <li key={step.id} className={step.state}><span>{step.title}<small>{step.detail}</small></span></li>
                ))}
              </ol>
              <div className="approve" id="approve" ref={approveRef} hidden={!demo.approval}>
                <p id="approveText">{demo.approval?.text}</p>
                <ul id="approveList" hidden={!demo.approval?.list.length}>
                  {demo.approval?.list.map((line) => <li key={line}>{line}</li>)}
                </ul>
                <div>
                  <button type="button" className="btn primary small" id="approveYes" onClick={() => demo.answer(true)}>Approve</button>
                  <button type="button" className="btn ghost small" id="approveNo" onClick={() => demo.answer(false)}>Not now</button>
                </div>
              </div>
              <div className="result" id="result" hidden={!demo.result}>
                <p id="resultText">{demo.result?.text}</p>
                <button type="button" className="btn ghost small" id="saveSkill" hidden={!demo.result?.skill} disabled={demo.result?.saved} onClick={demo.save}>
                  {demo.result?.saved ? 'Saved' : 'Save as skill'}
                </button>
              </div>
              <p className="sr-only" role="status" id="announce">{demo.announcement}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="skills">
        <h3>Your skills</h3>
        <ul id="skillList">
          {demo.skills.length === 0 && <li className="empty">Nothing saved yet. Finish a task, then save it.</li>}
          {demo.skills.map((name) => (
            <li key={name} className="book"><span>{name}<br /><small>review before it runs</small></span></li>
          ))}
        </ul>
      </div>
    </section>
  );
}

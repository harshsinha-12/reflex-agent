'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import { Approval } from '@/components/ui/Approval';
import { Button } from '@/components/ui/Button';
import { Steps } from '@/components/ui/Steps';
import { TalkBar } from '@/components/ui/TalkBar';
import { reducedMotion } from '@/lib/motion';
import { DemoStage } from './DemoStage';
import { ORDER, TASKS } from './tasks';
import { useVoiceDemo } from './useVoiceDemo';

function Clock() {
  const [time, setTime] = useState('9:41');
  useEffect(
    () => setTime(new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })),
    [],
  );
  return <span id="clock">{time}</span>;
}

export function Demo() {
  const demo = useVoiceDemo();
  const approveRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (demo.approval)
      approveRef.current?.scrollIntoView({
        block: 'nearest',
        behavior: reducedMotion() ? 'auto' : 'smooth',
      });
  }, [demo.approval]);

  return (
    <section className="demo wrap" id="demo" aria-labelledby="demo-title">
      <div className="sec-head">
        <h2 id="demo-title">
          Say it once.
          <br />
          See every step.
        </h2>
        <p>A scripted concept. It doesn&apos;t use your mic or touch your Mac.</p>
      </div>

      <div className="chips" role="group" aria-label="Pick a command to try">
        <span className="try" aria-hidden="true">
          Try saying
        </span>
        {ORDER.map((key) => (
          <button
            key={key}
            type="button"
            data-task={key}
            aria-pressed={demo.pressed === key}
            className={demo.cued === key ? 'cue' : undefined}
            onClick={() => demo.start(key)}
          >
            &ldquo;{TASKS[key].phrase}&rdquo;
          </button>
        ))}
      </div>

      <div className="voice" ref={demo.voiceRef}>
        <TalkBar
          idPrefix=""
          said={demo.said}
          hint={demo.micLabel}
          listening={demo.listening}
          held={demo.held}
          running={demo.running}
          onPress={demo.micDown}
          onRelease={demo.micUp}
          onBareClick={demo.heardNext}
          onStop={demo.stop}
        />

        <div className="mac">
          <div className="menubar" aria-hidden="true">
            <span className="app" id="mbApp">
              {demo.app}
            </span>
            <span>File</span>
            <span>Edit</span>
            <span>View</span>
            <span className="grow" />
            <span className={demo.status.live ? 'mb-reflex live' : 'mb-reflex'} id="mbState">
              <i />
              <b>{demo.status.label}</b>
            </span>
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
              <Steps steps={demo.steps} id="steps" />
              <Approval
                idPrefix=""
                ref={approveRef}
                hidden={!demo.approval}
                question={demo.approval?.text}
                changes={demo.approval?.list}
                onAnswer={demo.answer}
              />
              <div className="result" id="result" hidden={!demo.result}>
                <p id="resultText">{demo.result?.text}</p>
                <Button
                  size="small"
                  variant="ghost"
                  id="saveSkill"
                  hidden={!demo.result?.skill}
                  disabled={demo.result?.saved}
                  onClick={demo.save}
                >
                  {demo.result?.saved ? 'Saved' : 'Save as skill'}
                </Button>
              </div>
              <p className="sr-only" role="status" id="announce">
                {demo.announcement}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="skills">
        <h3>Your skills</h3>
        <ul id="skillList">
          {demo.skills.length === 0 && (
            <li className="empty">Nothing saved yet. Finish a task, then save it.</li>
          )}
          {demo.skills.map((name) => (
            <li key={name} className="book">
              <span>
                {name}
                <br />
                <small>review before it runs</small>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

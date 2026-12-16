'use client';

import { useEffect, useRef, useState } from 'react';
import type { Step } from '@/components/ui/Steps';
import { react } from '@/lib/lamp-stage';
import { reducedMotion } from '@/lib/motion';
import { playListen, playMiss, playSend, playStop } from '@/lib/sounds';
import {
  EMPTY_SCENE,
  ORDER,
  TASKS,
  type Scene,
  type Task,
  type TaskContext,
  type TaskKey,
} from './tasks';

type Run = {
  key: TaskKey;
  task: Task;
  controller: AbortController;
  done: string[];
  partial: string;
  phase: 'listening' | 'working';
};
type Press =
  { interrupt: true } | { interrupt: false; run: Run; release: () => void; heard: boolean };

const stopped = () => new DOMException('stopped', 'AbortError');
const ignoreStop = (error: Error) => {
  if (error.name !== 'AbortError') throw error;
};

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(stopped());
    const stop = () => {
      clearTimeout(id);
      reject(stopped());
    };
    const id = setTimeout(
      () => {
        signal.removeEventListener('abort', stop);
        resolve();
      },
      reducedMotion() ? Math.min(ms, 160) : ms,
    );
    signal.addEventListener('abort', stop, { once: true });
  });
}

/* Push to talk, a visible plan, approval before changes, and a Stop that reports what already ran.
   Everything async reads refs and calls state setters, so no closure can go stale mid-run. */
export function useVoiceDemo() {
  const [view, setView] = useState<{ task: TaskKey | null; id: number }>({ task: null, id: 0 });
  const [scene, setScene] = useState<Scene>(EMPTY_SCENE);
  const [steps, setSteps] = useState<Step[]>([]);
  const [approval, setApproval] = useState<{ text: string; list: string[] } | null>(null);
  const [result, setResult] = useState<{ text: string; skill?: string; saved: boolean } | null>(
    null,
  );
  const [skills, setSkills] = useState<string[]>([]);
  const [said, setSaid] = useState('Say something.');
  const [listening, setListening] = useState(false);
  const [micLabel, setMicLabel] = useState('Hold to talk');
  const [held, setHeld] = useState(false);
  const [status, setStatus] = useState({ label: 'Ready', live: false });
  const [app, setApp] = useState('Finder');
  const [pressed, setPressed] = useState<TaskKey | null>(null);
  const [cued, setCued] = useState<TaskKey>('tidy');
  const [running, setRunning] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  const runRef = useRef<Run | null>(null);
  const pressRef = useRef<Press | null>(null);
  const turnRef = useRef(0); // which phrase the mic "hears" next
  const ids = useRef(0);
  const answerRef = useRef<((yes: boolean) => void) | null>(null);
  const voiceRef = useRef<HTMLDivElement>(null);

  const nextKey = () => ORDER[turnRef.current % ORDER.length];
  const report = (label: string, live = false) => setStatus({ label, live });

  function showResult(text: string, skill?: string) {
    setResult({ text, skill, saved: false });
    setAnnouncement(text);
  }

  function contextFor(run: Run): TaskContext {
    const { signal } = run.controller;
    const titles = new Map<number, string>();
    const update = (id: number, patch: Partial<Step>) =>
      setSteps((all) => all.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    const context: TaskContext = {
      wait: (ms) => sleep(ms, signal),
      addStep(title, detail) {
        const id = ++ids.current;
        titles.set(id, title);
        setSteps((all) => [...all, { id, title, detail, state: 'now' }]);
        setAnnouncement(title);
        return id;
      },
      setDetail: (id, detail) => update(id, { detail }),
      finishStep(id) {
        update(id, { state: 'done' });
        run.done.push(titles.get(id)!.toLowerCase());
      },
      async runStep(title, detail, during) {
        const id = context.addStep(title, detail);
        await during?.();
        await sleep(820, signal);
        context.finishStep(id);
      },
      show: (patch) => setScene((current) => ({ ...current, ...patch })),
      partial: (text) => {
        run.partial = text;
      },
    };
    return context;
  }

  function prepare(key: TaskKey) {
    runRef.current?.controller.abort();
    const task = TASKS[key];
    const run: Run = {
      key,
      task,
      controller: new AbortController(),
      done: [],
      partial: '',
      phase: 'listening',
    };
    runRef.current = run;
    turnRef.current = ORDER.indexOf(key) + 1;
    setCued(key);
    setPressed(key);
    setSteps([]);
    setApproval(null);
    setResult(null);
    setRunning(true);
    setSaid('');
    setApp(task.app);
    setScene(EMPTY_SCENE);
    setView({ task: key, id: ++ids.current });
    return run;
  }

  async function listen(run: Run) {
    report('Listening', true);
    react('wide');
    setListening(true);
    if (reducedMotion()) return setSaid(run.task.say);
    for (const word of run.task.say.split(' ')) {
      await sleep(270, run.controller.signal);
      setSaid((current) => (current ? `${current} ${word}` : word));
    }
  }

  function ask(question: { text: string; list: string[] }, signal: AbortSignal) {
    return new Promise<boolean>((resolve, reject) => {
      const close = () => {
        setApproval(null);
        answerRef.current = null;
      };
      answerRef.current = (yes) => {
        close();
        resolve(yes);
      };
      signal.addEventListener(
        'abort',
        () => {
          close();
          reject(stopped());
        },
        { once: true },
      );
      setApproval(question);
      setAnnouncement(`Approval needed. ${question.text}`);
    });
  }

  async function execute(run: Run) {
    const {
      task,
      controller: { signal },
    } = run;
    if (signal.aborted) return;
    run.phase = 'working';
    // Short laptop screens: bring the whole pretend Mac above the talk bar before anything moves.
    if (innerWidth > 900)
      voiceRef.current?.scrollIntoView({
        block: 'nearest',
        behavior: reducedMotion() ? 'auto' : 'smooth',
      });
    setListening(false);
    react('open');
    setMicLabel('Hold to say stop');
    report('Working', true);

    const context = contextFor(run);
    for (const [index, [title, detail]] of task.steps.entries()) {
      await context.runStep(title, detail, task.during && (() => task.during!(index, context)));
    }
    let approved = true;
    if (task.approve) {
      report('Needs you', true);
      react('wide');
      approved = await ask(task.approve, signal);
      react('open');
    }
    if (approved) {
      report('Working', true);
      await task.act(context);
      report('Done');
      showResult(task.done, task.skill);
      react('done');
    } else {
      report('Ready');
      showResult(task.declined);
    }
    setRunning(false);
    setMicLabel('Hold to talk');
    setCued(nextKey());
    runRef.current = null;
  }

  /* Tapping a phrase plays it as if spoken. */
  function start(key: TaskKey) {
    playListen();
    const run = prepare(key);
    setMicLabel('Listening...');
    listen(run)
      .then(() => sleep(250, run.controller.signal))
      .then(() => execute(run))
      .catch(ignoreStop);
  }

  function stop() {
    const run = runRef.current;
    if (!run) return;
    playStop();
    run.controller.abort();
    runRef.current = null;
    setListening(false);
    setMicLabel('Hold to talk');
    setCued(nextKey());
    setSteps((all) => all.map((s) => (s.state === 'now' ? { ...s, state: 'halted' } : s)));
    setRunning(false);
    report('Stopped');
    react('open');
    const ran =
      run.partial ||
      (run.done.length ? `Already done: ${run.done.join(', ')}.` : 'Nothing had run yet.');
    showResult(`Stopped. Nothing else will run. ${ran}`);
  }

  /* Push to talk. Holding while a task runs is the voice "stop". */
  function micDown() {
    if (pressRef.current) return;
    setHeld(true);
    if (runRef.current?.phase === 'working') {
      pressRef.current = { interrupt: true };
      setSaid('Stop.');
      stop();
      return;
    }
    playListen();
    const run = prepare(nextKey());
    let release = () => {};
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    const press: Press = { interrupt: false, run, release, heard: false };
    pressRef.current = press;
    setMicLabel('Listening, keep holding');
    listen(run)
      .then(() => {
        press.heard = true;
        setMicLabel('Let go to run');
        return released;
      })
      .then(() => execute(run))
      .catch(ignoreStop);
  }

  function micUp() {
    const press = pressRef.current;
    if (!press) return;
    pressRef.current = null;
    setHeld(false);
    if (press.interrupt) return;
    if (press.heard) {
      playSend();
      return press.release();
    }
    playMiss();
    if (runRef.current !== press.run) return;
    press.run.controller.abort();
    runRef.current = null;
    turnRef.current = ORDER.indexOf(press.run.key); // try the same phrase again
    setListening(false);
    react('open');
    setRunning(false);
    report('Ready');
    setSaid("Didn't catch that.");
    setMicLabel('Hold until the sentence ends');
    setCued(press.run.key);
  }

  function save() {
    const name = result?.skill;
    if (!name) return;
    setSkills((all) => (all.includes(name) ? all : [...all, name]));
    setResult((current) => current && { ...current, saved: true });
    setAnnouncement(`${name} saved. You review it before it runs.`);
    react('done');
  }

  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector<HTMLDialogElement>('#access')?.open) stop();
    };
    addEventListener('keydown', escape);
    return () => {
      removeEventListener('keydown', escape);
      runRef.current?.controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- stop() only touches refs and state setters, so the first copy stays valid
  }, []);

  return {
    view,
    scene,
    steps,
    approval,
    result,
    skills,
    said,
    listening,
    micLabel,
    held,
    status,
    app,
    pressed,
    cued,
    running,
    announcement,
    voiceRef,
    start,
    stop,
    save,
    micDown,
    micUp,
    answer: (yes: boolean) => answerRef.current?.(yes),
    heardNext: () => {
      if (!pressRef.current) start(nextKey());
    },
  };
}

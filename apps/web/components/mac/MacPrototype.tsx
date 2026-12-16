'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Segmented } from '@/components/ui/Segmented';
import { setTheme, useTheme } from '@/lib/theme';
import { Desktop } from './Desktop';
import { Approve, Done, Menu, Moving, Send, Stopped, Talk, Unchanged, Working } from './Everyday';
import { History, Problems, Review, Settings, Skills } from './Manage';
import { GROUPS, IDS, titleOf, type Go, type ScreenId } from './screens';
import { Install, Model, Permissions } from './Setup';

const THEMES = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const;

const STATE: Partial<Record<ScreenId, string>> = {
  working: 'Working',
  approve: 'Needs you',
  moving: 'Working',
  send: 'Needs you',
  stopped: 'Stopped',
  unchanged: 'Ready',
  done: 'Done',
  problems: 'Needs you',
};

const fromHash = (): ScreenId => {
  const id = location.hash.slice(1) as ScreenId;
  return IDS.includes(id) ? id : 'install';
};

export function MacPrototype() {
  const theme = useTheme();
  const [{ screen, live }, setView] = useState<{ screen: ScreenId; live: boolean }>({
    screen: 'install',
    live: false,
  });

  const nav = useRef<HTMLElement>(null);

  const go = useCallback<Go>((id, live = false) => {
    history.replaceState(null, '', `#${id}`);
    setView({ screen: id, live });
  }, []);

  useEffect(() => {
    const sync = () => setView({ screen: fromHash(), live: false });
    sync();
    addEventListener('hashchange', sync);
    return () => removeEventListener('hashchange', sync);
  }, []);

  useEffect(() => {
    if (screen !== 'working' && screen !== 'approve' && screen !== 'moving') return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') go(screen === 'moving' ? 'stopped' : 'unchanged');
    };
    addEventListener('keydown', escape);
    return () => removeEventListener('keydown', escape);
  }, [screen, go]);

  // On phones the list is one scrolling row: keep the current screen in it, without moving the page.
  useEffect(() => {
    const list = nav.current!;
    const current = list.querySelector<HTMLElement>('[aria-current]')!;
    list.scrollLeft = current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
  }, [screen]);

  const props = { go };
  const views: Record<ScreenId, React.ReactNode> = {
    install: <Install {...props} />,
    permissions: <Permissions {...props} />,
    model: <Model {...props} />,
    menu: <Menu {...props} />,
    talk: <Talk {...props} />,
    working: <Working go={go} live={live} />,
    approve: <Approve {...props} />,
    moving: <Moving go={go} live={live} />,
    unchanged: <Unchanged {...props} />,
    send: <Send />,
    stopped: <Stopped {...props} />,
    done: <Done {...props} />,
    history: <History {...props} />,
    skills: <Skills {...props} />,
    review: <Review {...props} />,
    settings: <Settings {...props} />,
    problems: <Problems {...props} />,
  };

  return (
    <main className="m-page">
      <header className="m-top">
        <Link className="brand" href="/">
          <i aria-hidden="true" />
          reflex
        </Link>
        <p>Mac app, design prototype. Nothing here touches your Mac.</p>
        <Segmented label="Theme" options={THEMES} value={theme} onChange={setTheme} />
      </header>
      <h1 className="sr-only">Mac app screens</h1>
      <div className="m-layout">
        <nav className="m-nav" aria-label="Screens" ref={nav}>
          {GROUPS.map((group) => (
            <div key={group.name}>
              <h2>{group.name}</h2>
              <ul>
                {group.screens.map(([id, name]) => (
                  <li key={id}>
                    <a href={`#${id}`} aria-current={screen === id ? 'page' : undefined}>
                      {name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <Desktop
          state={STATE[screen] ?? 'Ready'}
          live={STATE[screen] === 'Working' || STATE[screen] === 'Needs you'}
          open={screen === 'menu'}
          go={go}
        >
          {/* A new key per screen resets its local state. */}
          <div className="m-screen" key={screen} data-screen={screen} aria-label={titleOf(screen)}>
            {views[screen]}
          </div>
        </Desktop>
      </div>
    </main>
  );
}

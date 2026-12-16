import type { CSSProperties } from 'react';
import { FILES, FOLDERS, PAPERS, TINTS, type Scene, type TaskKey } from './tasks';

const classes = (...names: (string | false)[]) => names.filter(Boolean).join(' ');

/* The pretend desktop behind the panel. Purely a picture of the scene state. */
export function DemoStage({ task, scene }: { task: TaskKey | null; scene: Scene }) {
  if (task === null)
    return (
      <div className="st-idle">
        A pretend desktop,
        <br />
        waiting for orders.
      </div>
    );

  if (task === 'tidy') {
    return (
      <>
        {FILES.map(([name, folder], i) => {
          const moved = i < scene.moved;
          const style = {
            left: `${4 + (moved ? folder : i % 3) * 33}%`,
            top: moved ? '74%' : `${2 + Math.floor(i / 3) * 22}%`,
            '--tag': TINTS[folder],
          } as CSSProperties;
          return (
            <div key={name} className={classes('file', moved && 'gone')} style={style}>
              {name}
            </div>
          );
        })}
        {FOLDERS.map((name, folder) => {
          const landed = FILES.slice(0, scene.moved).filter(([, to]) => to === folder).length;
          return (
            // A new key per arrival replays the bump.
            <div
              key={`${name}-${landed}`}
              className={classes('folder', landed > 0 && 'bump')}
              style={{ left: `${4 + folder * 33}%` }}
            >
              {name}
              <small>{landed === 0 ? '' : landed === 1 ? '1 file' : `${landed} files`}</small>
            </div>
          );
        })}
      </>
    );
  }

  if (task === 'test') {
    return (
      <div className={classes('win', 'code', scene.found && 'found')}>
        <header>
          <i />
          <i />
          <i />
          <span>sample-app</span>
        </header>
        <pre>
          {
            '// retry.test.ts\nconst calls = await run(alwaysFails);\nexpect(calls).toBe(3);\n\n// retry.ts\n40  export async function run(job) {\n'
          }
          <span className="hot">{'41    for (let i = 1; i < 3; i++) {'}</span>
          {'\n42      await attempt(job);\n43    }\n44  }'}
        </pre>
      </div>
    );
  }

  if (task === 'papers') {
    return (
      <>
        {PAPERS.map((paper, i) => (
          <div
            key={paper}
            className={classes(
              'win',
              'tabcard',
              i < scene.read && 'read',
              scene.gathered && 'gone',
            )}
            style={{ top: `${6 + i * 17}%` }}
          >
            {paper}
          </div>
        ))}
        <div className={classes('win', 'note', scene.note && 'on')}>
          <b>Five papers, one page</b>
          <ol>
            {PAPERS.map((paper) => (
              <li key={paper}>{paper}</li>
            ))}
          </ol>
        </div>
      </>
    );
  }

  return (
    <div className="win settings">
      <header>
        <i />
        <i />
        <i />
        <span>Displays</span>
      </header>
      <ul>
        <li>
          Resolution <span>Default</span>
        </li>
        <li>
          Auto-brightness <span className="toggle on" />
        </li>
        <li id="nsRow" className={classes(scene.target && 'target')}>
          Night Shift <span id="nsToggle" className={classes('toggle', scene.on && 'on')} />
        </li>
        <li>
          Refresh rate <span>60 Hz</span>
        </li>
      </ul>
    </div>
  );
}

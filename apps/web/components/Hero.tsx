import { HeroLamp } from './lamp/HeroLamp';
import { LandscapeView } from './LandscapeView';
import { SkyToy } from './SkyToy';

export function Hero() {
  return (
    <section className="room" id="top" aria-labelledby="hero-title">
      <LandscapeView />

      <div className="copy wrap">
        <h1 id="hero-title">
          Think it. <em>Done.</em>
        </h1>
        <p className="lede">
          A Mac assistant you talk to. It is being built to use your apps directly, and to ask
          before anything it can&apos;t undo.
        </p>
        <div className="actions">
          <button type="button" className="btn primary" data-access="free">
            Get early access
          </button>
          <a className="quiet" href="#demo">
            Try the demo
          </a>
        </div>
        <p className="status">In development. Nothing to download yet.</p>
      </div>

      <SkyToy />

      <div className="scene">
        <div className="prop mug" aria-hidden="true">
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

        <div className="prop laptop" aria-hidden="true">
          <svg viewBox="0 0 340 222">
            <rect className="shell" x="34" y="6" width="272" height="188" rx="14" />
            <rect className="screen" x="43" y="15" width="254" height="170" rx="7" />
            <rect className="bar" x="43" y="15" width="254" height="14" rx="7" />
            <circle cx="282" cy="22" r="3.4" fill="#E4572E" />
            <g className="win">
              <rect x="60" y="44" width="150" height="100" rx="8" />
              <path d="M74 64h86M74 80h112M74 96h66M74 112h98" />
            </g>
            <g className="overlay">
              <rect x="112" y="142" width="160" height="30" rx="15" />
              <circle cx="128" cy="157" r="5" fill="#E4572E" />
              <g className="bars">
                {[
                  'M146 152v10',
                  'M154 148v18',
                  'M162 151v12',
                  'M170 146v22',
                  'M178 150v14',
                  'M186 153v8',
                  'M194 149v16',
                  'M202 154v6',
                ].map((d) => (
                  <path key={d} d={d} />
                ))}
              </g>
            </g>
            <path className="deck" d="M6 200h328l-10 14c-3 4-7 6-12 6H28c-5 0-9-2-12-6Z" />
            <path className="notch" d="M142 200h56c0 5-4 7-9 7h-38c-5 0-9-2-9-7Z" />
          </svg>
        </div>

        <div className="prop plant" aria-hidden="true">
          <svg viewBox="0 0 110 190">
            <g className="leaves">
              <path className="l1" d="M55 132C20 118 8 84 14 58c28 8 46 36 41 74Z" />
              <path className="l2" d="M55 132C86 112 102 82 96 46c-30 14-48 46-41 86Z" />
              <path className="l3" d="M55 132C34 90 40 44 60 12c18 30 20 78-5 120Z" />
              <path
                className="vein"
                d="M55 132C40 108 26 84 20 66M55 132c16-24 28-48 36-72M55 132c0-34 2-70 5-100"
              />
            </g>
            <path className="pot" d="M24 130h62l-8 54c-1 4-4 6-8 6H40c-4 0-7-2-8-6Z" />
            <path className="lip" d="M20 124h70v12H20Z" />
          </svg>
        </div>

        <HeroLamp />
      </div>
    </section>
  );
}

import { LandscapeView } from './LandscapeView';
import { ReflexTest } from './ReflexTest';

export function Footer() {
  return (
    <footer className="foot" aria-labelledby="foot-title">
      <LandscapeView footer />
      <ReflexTest />
      <div className="foot-desk">
        <div className="wrap foot-row">
          <a className="brand" href="#top">
            <i aria-hidden="true" />
            reflex
          </a>
          <nav aria-label="Footer">
            <a href="#demo">How it works</a>
            <a href="#pricing">Pricing</a>
            <a href="#questions">Questions</a>
            <a href="https://github.com/harshsinha-12/reflex-agent" rel="noopener" target="_blank">
              GitHub
            </a>
          </nav>
          <span>Built by Harsh Sinha</span>
        </div>
      </div>
    </footer>
  );
}

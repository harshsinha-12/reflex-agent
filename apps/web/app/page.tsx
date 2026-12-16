import { LandscapeView } from '@/components/LandscapeView';
import { PageStage } from '@/components/lamp/PageStage';

export default function LandingPage() {
  return (
    <>
      <PageStage />
      <main id="main">
        <section className="room" aria-label="Landscape">
          <LandscapeView />
        </section>
      </main>
    </>
  );
}

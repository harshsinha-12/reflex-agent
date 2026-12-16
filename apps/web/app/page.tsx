import { Hero } from '@/components/Hero';
import { Nav } from '@/components/Nav';
import { PageStage } from '@/components/lamp/PageStage';

export default function LandingPage() {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <PageStage />
      <Nav />
      <main id="main">
        <Hero />
      </main>
    </>
  );
}

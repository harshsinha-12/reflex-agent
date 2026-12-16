import { Hero } from '@/components/Hero';
import { Nav } from '@/components/Nav';
import { Demo } from '@/components/demo/Demo';
import { PageStage } from '@/components/lamp/PageStage';

export default function LandingPage() {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <PageStage />
      <Nav />
      <main id="main">
        <Hero />
        <Demo />
      </main>
    </>
  );
}

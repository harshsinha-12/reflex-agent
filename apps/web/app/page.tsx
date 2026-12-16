import { AccessDialog } from '@/components/AccessDialog';
import { Charge } from '@/components/Charge';
import { Hero } from '@/components/Hero';
import { Nav } from '@/components/Nav';
import { Pricing } from '@/components/Pricing';
import { Questions } from '@/components/Questions';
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
        <Charge />
        <Pricing />
        <Questions />
      </main>
      <AccessDialog />
    </>
  );
}

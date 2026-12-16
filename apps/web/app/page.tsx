import { AccessDialog } from '@/components/AccessDialog';
import { Charge } from '@/components/Charge';
import { Demo } from '@/components/demo/Demo';
import { Footer } from '@/components/Footer';
import { Hero } from '@/components/Hero';
import { PageStage } from '@/components/lamp/PageStage';
import { Nav } from '@/components/Nav';
import { Pricing } from '@/components/Pricing';
import { Questions } from '@/components/Questions';

export default function LandingPage() {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <PageStage />
      <Nav />
      <main id="main">
        <Hero />
        <Demo />
        <Charge />
        <Pricing />
        <Questions />
      </main>
      <Footer />
      <AccessDialog />
    </>
  );
}

import LandingNavbar from '@/components/landing/navbar';
import Hero from '@/components/landing/hero';
import Features from '@/components/landing/features';
import CtaStrip from '@/components/landing/cta-strip';
import HowItWorks from '@/components/landing/how-it-works';
import Benefits from '@/components/landing/benefits';
import SectionCta from '@/components/landing/section-cta';
import FaqSection from '@/components/landing/faq';
import LandingFooter from '@/components/landing/footer';

export default function HomePage() {
  return (
    <main>
      <LandingNavbar />
      <Hero />
      <SectionCta title="Join dates that actually happen" subtitle="Create a profile and start joining curated events in your city." />
      <Features />
      <Benefits />
      <HowItWorks />
      <FaqSection />
      <CtaStrip />
      <LandingFooter />
    </main>
  );
}

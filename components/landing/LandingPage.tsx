import { LatestGuidesSection } from "@/components/blog/LatestGuidesSection";
import { FaqSection } from "@/components/landing/Faq";
import { Features } from "@/components/landing/Features";
import { FinalCta } from "@/components/landing/FinalCta";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Navbar } from "@/components/landing/Navbar";
import { Privacy } from "@/components/landing/Privacy";
import { HOME_FAQS } from "@/lib/faq-data";

export function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <Navbar />
      <main className="flex-1">
        <Hero />
        <HowItWorks />
        <Features />
        <Privacy />
        <FaqSection
          id="faq"
          title="Frequently asked questions"
          subtitle="Clear answers on local browser privacy, EXIF removal, masking styles, and video exports."
          items={HOME_FAQS}
        />
        <LatestGuidesSection />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}

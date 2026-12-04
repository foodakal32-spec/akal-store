import DittoMotion from "./ditto/DittoMotion";
import HeroSection from "./sections/hero-section";
import ProductGridSection from "./sections/product-grid-section";
import KitchenSection from "./sections/kitchen-section";
import HowItWorksSection from "./sections/how-it-works-section";
import ReviewsSection from "./components/stagger-testimonials";
import RealOrganicBeansSection from "./sections/real-organic-beans-section";
import LogoCloudSection from "./sections/logo-cloud-section";
import HomeSection from "./components/home-section";

export default function Page() {
  return (
    <>
      <div className="block" data-cid="n1" id="main">
        <div className="min-h-screen flex relative flex-col justify-start items-center content-center overflow-clip theme-beige" data-cid="n2">
          <div className="contents min-w-0" data-cid="n3">
            <HeroSection />
          </div>
          {/* each one can be hidden from the dashboard: see src/lib/home-sections.ts */}
          <HomeSection id="categories"><KitchenSection /></HomeSection>
          <HomeSection id="bestsellers"><ProductGridSection /></HomeSection>
          <HomeSection id="howto"><HowItWorksSection /></HomeSection>
          <HomeSection id="reviews"><ReviewsSection /></HomeSection>
          <HomeSection id="instagram">
            <div className="contents min-w-0" data-cid="n223">
              <RealOrganicBeansSection />
            </div>
          </HomeSection>
          <div className="contents min-w-0" data-cid="n242">
            <LogoCloudSection />
          </div>
        </div>
        <div className="block" data-cid="n373" id="overlay" />
      </div>
      {" "}
      <DittoMotion spec={{"waapi":[],"rotators":[],"reveals":[],"marquees":[]}} />
    </>
  );
}

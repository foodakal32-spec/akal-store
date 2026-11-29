import { Suspense } from "react";
import SiteHeader from "../components/site-header";
import GlassBackground from "../components/glass-background";
import LogoCloudSection from "../sections/logo-cloud-section";
import QueryProduct from "../components/query-product";

// Page for products added from the dashboard after the site was built: /produit?p=<slug>.
export const metadata = {
  title: "Produit — AKAL أكال",
};

export default function ProduitPage() {
  return (
    <main className="w-full min-h-screen relative theme-beige">
      <GlassBackground />
      <div className="relative z-10">
        <div className="max-lg:pb-3"><SiteHeader plainNav /></div>
        <div className="lg:px-10 lg:py-10">
          <Suspense>
            <QueryProduct />
          </Suspense>
        </div>
      </div>

      <div className="max-md:hidden">
        <LogoCloudSection />
      </div>
    </main>
  );
}

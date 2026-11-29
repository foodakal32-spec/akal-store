import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteHeader from "../../components/site-header";
import GlassBackground from "../../components/glass-background";
import LiveProduct from "../../components/live-product";
import LogoCloudSection from "../../sections/logo-cloud-section";
import { getProduct, productDetails } from "../../product-data";

export function generateStaticParams() {
  return productDetails.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) return {};
  return {
    title: `${product.name} — AKAL أكال`,
    description: `${product.short}. ${product.description}`,
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();

  return (
    <main className="w-full min-h-screen relative theme-beige">
      <GlassBackground />
      <div className="relative z-10">
        <div className="max-lg:pb-3"><SiteHeader plainNav /></div>
        <div className="lg:px-10 lg:py-10">
          <LiveProduct slug={slug} />
        </div>
      </div>

      <div className="max-md:hidden">
        <LogoCloudSection />
      </div>
    </main>
  );
}

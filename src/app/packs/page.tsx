import { T } from "../components/i18n";
import SiteHeader from "../components/site-header";
import SiteLink from "../components/site-link";
import LogoCloudSection from "../sections/logo-cloud-section";
import { WHATSAPP_URL } from "../product-data";

export const metadata = {
  title: "Packs & offres — AKAL أكال",
  description: "Les packs et offres AKAL : nos produits naturels faits maison, réunis à prix doux.",
};

const font = "[font-family:Inter,_'Inter_Placeholder',_sans-serif]";

/** Packs / offers page. No packs are defined yet, so it shows a friendly placeholder with ways to order. */
export default function PacksPage() {
  return (
    <main className="w-full min-h-screen relative theme-beige">
      <section className="w-full relative z-10">
        <SiteHeader plainNav />

        <div className="w-full max-w-xl mx-auto px-5 pt-10 pb-4 text-center">
          <h1 className={`text-[1.875rem] font-bold leading-9 tracking-[-1px] text-[#2B2B2B] md:text-[2.5rem] md:leading-[2.75rem] ${font}`}>
            <T fr="Packs & offres" ar="العروض والباقات" />
          </h1>
          <p className={`mt-3 text-base leading-relaxed text-[#5F5F5F] ${font}`}>
            <T fr="Nos produits réunis en packs, à prix doux." ar="منتجاتنا مجمّعة في باقات بأسعار مميزة." />
          </p>
        </div>

        <div className="w-full max-w-xl mx-auto px-5 pt-4 pb-16">
          <div className="flex flex-col items-center gap-4 rounded-2xl bg-white p-8 text-center shadow-[0_2px_14px_rgba(43,43,43,0.08)]">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F3EAD3] text-[#9C7F3C]" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="8" width="18" height="13" rx="2" /><path d="M12 8v13M3 12h18M7.5 8a2.5 2.5 0 1 1 4.5-1.5A2.5 2.5 0 1 1 16.5 8" /></svg>
            </span>
            <h2 className={`text-xl font-bold text-[#2B2B2B] ${font}`}>
              <T fr="Les packs arrivent bientôt" ar="الباقات قادمة قريباً" />
            </h2>
            <p className={`text-[0.95rem] leading-6 text-[#5F5F5F] ${font}`}>
              <T
                fr="En attendant, composez votre propre sélection ou demandez-nous une offre sur WhatsApp."
                ar="في انتظار ذلك، اختر منتجاتك بنفسك أو اطلب منا عرضاً عبر واتساب."
              />
            </p>
            <div className="mt-2 flex w-full flex-col gap-3">
              <SiteLink href="/produits" className={`flex h-13 items-center justify-center rounded-full bg-[#344E2F] px-6 text-base font-semibold text-white ${font}`}>
                <T fr="Voir les produits" ar="تصفح المنتجات" />
              </SiteLink>
              <SiteLink href={WHATSAPP_URL} target="_blank" className={`flex h-13 items-center justify-center rounded-full border-2 border-[#344E2F] px-6 text-base font-semibold text-[#344E2F] ${font}`}>
                <T fr="Demander une offre" ar="اطلب عرضاً" />
              </SiteLink>
            </div>
          </div>
        </div>
      </section>

      <div className="relative z-10">
        <LogoCloudSection />
      </div>
    </main>
  );
}

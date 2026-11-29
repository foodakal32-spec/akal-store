import { Amiri, Cormorant_Garamond, Jost } from "next/font/google";
import SiteLink from "../components/site-link";
import LogoBadge from "../components/logo-badge";
import { T } from "../components/i18n";

const serif = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600"], style: ["normal", "italic"], display: "swap" });
const arabic = Amiri({ subsets: ["arabic"], weight: ["400", "700"], display: "swap" });
const sans = Jost({ subsets: ["latin"], weight: ["400", "500", "600"], display: "swap" });

/**
 * Hero slide 3 (delivery). Phone: olive band with the logo on top, message below on beige.
 * md and up: message on the start side, the olive panel with a larger logo on the end side.
 * lg and up: the message is start-aligned, with the three promises beside the button.
 */
export default function HeroSlideDelivery() {
  return (
    <div className={`flex w-full flex-1 flex-col bg-[#F5F1E8] text-center md:grid md:grid-cols-[1.15fr_0.85fr] lg:grid-cols-[61fr_39fr] ${sans.className}`}>
      <div className="keep-dark flex h-60 shrink-0 items-center justify-center bg-[#344E2F] md:order-2 md:h-auto md:py-16 lg:py-10">
        <LogoBadge alt="AKAL أكال" className="w-44 md:w-64 lg:w-64 xl:w-72" />
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-6 pt-8 pb-16 md:order-1 md:px-10 md:py-20 lg:py-12 lg:items-start lg:pe-8 lg:ps-12 lg:text-start xl:ps-[max(5rem,calc(50vw-37.1875rem))]">
        <p className="rounded-full bg-[#C98A5B] px-4 py-2 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-[#2B2B2B] md:text-sm md:tracking-[0.18em] lg:text-xs">
          <T fr="Nouveau · Livraison disponible" ar="جديد · التوصيل متوفر" />
        </p>

        <h2 className="mt-5 text-[#344E2F]">
          <span className={`block text-[2.75rem] font-semibold leading-[1.1] tracking-[-0.5px] md:text-[4rem] lg:text-[4rem] xl:text-[4.75rem] lg:leading-[1.05] ${serif.className} rtl:hidden`}>
            <span className="block">Le naturel,</span>
            <em className="block font-medium italic">livré chez vous.</em>
          </span>
          <span className={`hidden text-[2.4rem] font-bold leading-[1.4] md:text-[3.25rem] lg:text-[3.25rem] rtl:block ${arabic.className}`}>
            <span className="block">الطبيعي،</span>
            <span className="block font-normal">يصلكم حتى الباب.</span>
          </span>
        </h2>

        <p lang="ar" dir="rtl" className={`mt-3 text-2xl text-[#344E2F] md:text-3xl lg:mt-4 lg:text-2xl ${arabic.className}`}>
          من الأرض إلى دارك
        </p>

        <p className="mt-4 max-w-[23rem] text-base leading-7 text-[#2B2B2B] md:max-w-[30rem] md:text-xl md:leading-9 lg:mt-4 lg:max-w-[30rem] lg:text-lg lg:leading-8">
          <span className="lg:hidden">
            <T
              fr="Produits AKAL faits main, sans conservateurs, livrés à Rabat et environs."
              ar="منتجات أكال يدوية الصنع وبدون مواد حافظة، نوصلها إلى الرباط ونواحيها."
            />
          </span>
          <span className="hidden lg:inline">
            <T
              fr="Commandez vos produits AKAL, faits main et sans conservateurs, livrés à Rabat et dans les environs."
              ar="اطلب منتجات أكال المصنوعة يدوياً وبدون مواد حافظة، ونوصلها إلى الرباط ونواحيها."
            />
          </span>
        </p>

        <div className="mt-6 flex w-full flex-col items-center md:mt-8 lg:mt-7 lg:flex-row lg:flex-wrap lg:gap-x-8 lg:gap-y-4">
          <SiteLink
            href="/produits"
            className="flex h-16 w-full max-w-[22rem] items-center justify-center rounded-full bg-[#344E2F] px-8 text-lg font-semibold text-[#F5F1E8] shadow-[0_8px_20px_rgba(52,78,47,0.3)] transition-all hover:bg-[#2a4026] active:scale-[0.98] lg:h-14 lg:w-auto lg:whitespace-nowrap lg:px-8 lg:text-base"
          >
            <T fr="Commander maintenant" ar="اطلب الآن" />
          </SiteLink>

          <ul className="mt-5 flex items-center justify-center gap-5 text-base font-semibold text-[#344E2F] md:gap-8 lg:mt-0 lg:gap-6">
            <li><T fr="Rapide" ar="سرعة" /></li>
            <li><T fr="Qualité" ar="جودة" /></li>
            <li><T fr="Réductions" ar="تخفيضات" /></li>
          </ul>
        </div>
      </div>
    </div>
  );
}

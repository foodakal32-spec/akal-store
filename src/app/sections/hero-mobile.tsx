import { Amiri, Cormorant_Garamond, Jost } from "next/font/google";
import SiteLink from "../components/site-link";
import { T } from "../components/i18n";
import { WHATSAPP_URL } from "../product-data";

const serif = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600"], style: ["normal", "italic"], display: "swap" });
const arabic = Amiri({ subsets: ["arabic"], weight: ["400", "700"], display: "swap" });
const sans = Jost({ subsets: ["latin"], weight: ["400", "500", "600"], display: "swap" });

/**
 * Home hero. Phone: centered stack (logo seal on top). md and up: two columns,
 * text on the start side, the logo seal with gold rings on the end side.
 */
export default function HeroMobile() {
  return (
    <div
      className={`hero-mobile relative mx-auto grid w-full max-w-337.5 items-center px-6 pt-24 pb-10 text-center md:grid-cols-[1.15fr_0.85fr] md:gap-10 md:px-12 md:pt-28 md:pb-20 md:text-start lg:px-20 ${sans.className}`}
    >
      {/* Logo seal: dotted gold ring (+ thin solid ring on PC) */}
      <div className="hero-mobile__in mx-auto md:order-2">
        <div className="rounded-full border-2 border-dotted border-[#C6A664]/80 p-3 md:p-5">
          <div className="rounded-full md:border md:border-[#C6A664]/70 md:p-6">
            <img
              src="/assets/logo.png.png"
              alt="AKAL أكال"
              width="192"
              height="192"
              className="h-48 w-48 rounded-full object-cover shadow-[0_0_0_5px_#fff,0_14px_30px_rgba(43,43,43,0.18)] md:h-[17rem] md:w-[17rem] md:shadow-[0_0_0_7px_#fff,0_24px_50px_rgba(43,43,43,0.2)] lg:h-[22rem] lg:w-[22rem]"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center md:order-1 md:items-start">
        <p className="hero-mobile__in mt-7 flex items-center gap-4 text-[0.8rem] font-medium uppercase tracking-[0.22em] text-[#344E2F] md:mt-0 md:text-sm md:tracking-[0.28em] [animation-delay:80ms]">
          <span className="hidden h-0.5 w-14 bg-[#C6A664] md:block" aria-hidden="true" />
          <T fr="Artisanal · 100 % bio · Maroc" ar="حِرفي · طبيعي 100% · مغربي" />
        </p>

        <h1 className="hero-mobile__in mt-4 !text-[#344E2F] [&_*]:!text-[#344E2F] md:mt-6 [animation-delay:160ms]">
          <span className={`block text-[2.75rem] font-semibold leading-[1.05] tracking-[-0.5px] md:text-[4.25rem] lg:text-[5.75rem] lg:leading-[1] ${serif.className} rtl:hidden`}>
            Le goût d&apos;antan,
            <em className="block font-medium italic">la confiance d&apos;aujourd&apos;hui.</em>
          </span>
          <span className={`hidden text-[2.4rem] font-bold leading-[1.35] md:text-[3.5rem] lg:text-[4.5rem] rtl:block ${arabic.className}`}>
            طعم زمان،
            <span className="block font-normal">بثقة اليوم.</span>
          </span>
        </h1>

        <p className="hero-mobile__in mt-5 max-w-[23rem] text-base leading-7 text-[#2B2B2B]/85 md:mt-7 md:max-w-[34rem] md:text-xl md:leading-9 [animation-delay:240ms]">
          <T
            fr="Les recettes de nos grands-mères, préparées à la main avec des ingrédients marocains purs."
            ar="وصفات جداتنا، نحضّرها يدوياً بمكونات مغربية نقية."
          />
        </p>

        <div className="hero-mobile__in mt-7 flex w-full max-w-[22rem] flex-col gap-3 md:mt-9 md:w-auto md:max-w-none md:flex-row md:gap-5 [animation-delay:320ms]">
          <SiteLink
            href="/produits"
            className="flex h-16 w-full items-center justify-center rounded-full bg-[#C98A5B] px-10 text-lg font-semibold text-[#2B2B2B] shadow-[0_8px_20px_rgba(201,138,91,0.35)] transition-all hover:bg-[#bd7d4e] active:scale-[0.98] md:w-auto"
          >
            <T fr="Découvrir nos produits" ar="اكتشف منتجاتنا" />
          </SiteLink>
          <SiteLink
            href={WHATSAPP_URL}
            target="_blank"
            className="hidden h-16 items-center justify-center rounded-full border-2 border-[#344E2F] px-10 text-lg font-semibold text-[#344E2F] transition-colors hover:bg-[#344E2F]/8 md:flex"
          >
            <T fr="Commander sur WhatsApp" ar="اطلب عبر واتساب" />
          </SiteLink>
        </div>

        <ul className="hero-mobile__in mt-5 flex w-full max-w-[22rem] items-center justify-between gap-1 whitespace-nowrap text-[0.78rem] font-medium text-[#2B2B2B] md:mt-10 md:w-auto md:max-w-none md:justify-start md:gap-8 md:text-base [animation-delay:400ms]">
          {[
            <T key="a" fr="Sans conservateurs" ar="بدون مواد حافظة" />,
            <T key="b" fr="100 % fait main" ar="صنع يدوي 100%" />,
            <T key="c" fr="Livraison partout" ar="توصيل لكل المغرب" />,
          ].map((label, i) => (
            <li key={i} className="flex items-center gap-2.5">
              <span className="hidden h-2 w-2 rounded-full bg-[#C6A664] md:block" aria-hidden="true" />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

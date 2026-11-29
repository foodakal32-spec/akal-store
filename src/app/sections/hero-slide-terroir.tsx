import { Amiri, Cormorant_Garamond, Jost } from "next/font/google";
import SiteLink from "../components/site-link";
import { WHATSAPP_URL } from "../product-data";
import { T } from "../components/i18n";

const serif = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600"], style: ["normal", "italic"], display: "swap" });
const arabic = Amiri({ subsets: ["arabic"], weight: ["400", "700"], display: "swap" });
const sans = Jost({ subsets: ["latin"], weight: ["400", "500", "600"], display: "swap" });

/** The picture cards below lg. The date syrup has no photo yet, so it shows the placeholder. */
const PHOTO_CARDS = [
  { ar: "سكر التمر", fr: "Sucre de dattes", slug: "sucre-de-dattes", image: "photos/date-sugar-cut.webp" },
  { ar: "دبس التمر", fr: "Dibs", slug: "sirop-de-dattes", image: "placeholder-cut.svg" },
  { ar: "المسكة", fr: "Mastic", slug: "mastic-pur", image: "photos/mastic-cut.webp" },
  { ar: "ماء الورد", fr: "Eau de rose", slug: "eau-de-rose", image: "photos/rose-water-cut.webp" },
];

/** The product cards of the PC layout. */
const CARDS = [
  { ar: "سكر التمر", fr: "Sucre de dattes", slug: "sucre-de-dattes", image: "photos/date-sugar-cut.webp" },
  { ar: "دبس التمر", fr: "Sirop de dattes", slug: "sirop-de-dattes", image: "placeholder-cut.svg" },
  { ar: "المسكة الحرة", fr: "Mastic authentique", slug: "mastic-pur", image: "photos/mastic-cut.webp" },
  { ar: "ماء الورد", fr: "Eau de rose bio", slug: "eau-de-rose", image: "photos/rose-water-cut.webp" },
  { ar: "الحنة بالأعشاب", fr: "Henné aux herbes", slug: "henne-naturel", image: "photos/henna-cut.webp" },
  { ar: "الزبدة الطبيعية", fr: "Beurre naturel", slug: "beurre-naturel", image: "placeholder-cut.svg" },
];

/**
 * Hero slide 2, olive panel. Below lg: centered stack with product picture cards and a small logo.
 * lg and up: text and two buttons on the start side, a grid of product cards on the end side.
 */
export default function HeroSlideTerroir() {
  return (
    <div className={`keep-dark flex h-full w-full flex-1 flex-col justify-center bg-[#344E2F] ${sans.className}`}>
      <div className="mx-auto flex w-full max-w-337.5 flex-col items-center px-6 py-12 text-center md:px-12 md:py-16 lg:py-10 lg:grid lg:grid-cols-2 lg:gap-10 lg:text-start xl:px-20">
      <div className="flex w-full flex-col items-center lg:items-start">
      <p className="relative text-[0.8rem] font-medium uppercase tracking-[0.28em] text-[#C6A664] md:text-sm">
        <T fr="Natural · Organic · Bio" ar="طبيعي · عضوي · بيو" />
      </p>

      <h2 className="relative mt-5">
        <span className={`block text-[2.75rem] font-semibold leading-[1.08] tracking-[-0.5px] text-[#F5F1E8] md:text-[4.25rem] lg:text-[4rem] xl:text-[4.5rem] ${serif.className} rtl:hidden`}>
          <span className="block">Du terroir</span>
          <span className="block">marocain</span>
          <em className="block font-medium italic text-[#C6A664]">à votre table.</em>
        </span>
        <span className={`hidden text-[2.4rem] font-bold leading-[1.4] text-[#F5F1E8] md:text-[3.5rem] lg:text-[3.25rem] rtl:block ${arabic.className}`}>
          <span className="block">من أرض المغرب</span>
          <span className="block text-[#C6A664]">إلى مائدتكم.</span>
        </span>
      </h2>

      <p className="relative mt-5 max-w-[23rem] text-base leading-7 text-[#F5F1E8] md:max-w-[36rem] md:text-xl md:leading-9 lg:mt-5 lg:max-w-[30rem] lg:text-lg lg:leading-8">
        <T
          fr="Sucre de dattes, dibs, mastic, eau de rose… "
          ar="سكر التمر، الدبس، المسكة، ماء الورد… "
        />
        <span className="hidden lg:inline">
          <T fr="des produits " ar="منتجات " />
        </span>
        <T fr="purs, faits main, sans conservateurs." ar="نقية، يدوية الصنع وبدون مواد حافظة." />
      </p>

      {/* one row, so this slide stays about as tall as the others (the hero takes the tallest slide) */}
      <ul className="relative -mx-3 mt-5 grid w-[calc(100%+1.5rem)] max-w-[26rem] grid-cols-4 gap-1.5 md:mx-0 md:w-full md:max-w-[40rem] md:gap-3 lg:hidden">
        {PHOTO_CARDS.map((c) => (
          <li key={c.slug}>
            <SiteLink
              href={`/produits/${c.slug}`}
              className="flex h-full flex-col items-center gap-1 rounded-2xl border border-[#C6A664]/75 bg-[#41593A] px-1 pt-2 pb-2.5 text-center transition-transform active:scale-[0.97]"
            >
              {/* a soft light behind the product keeps dark jars and bottles readable on olive */}
              <span className="flex h-24 w-full items-center justify-center bg-[radial-gradient(closest-side,rgba(245,241,232,0.32),rgba(245,241,232,0))] md:h-32">
                <img src={`/assets/akal/${c.image}`} alt="" loading="lazy" className="h-full w-full object-contain [filter:drop-shadow(0_6px_8px_rgba(0,0,0,0.35))]" />
              </span>
              <bdi className="text-sm font-bold leading-5 text-[#C6A664] md:text-lg md:leading-7">{c.ar}</bdi>
              <span dir="ltr" className="text-xs leading-4 text-[#F5F1E8] md:text-sm">{c.fr}</span>
            </SiteLink>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex w-full max-w-[22rem] flex-col items-center md:mt-8 lg:mt-7 lg:w-auto lg:max-w-none lg:flex-row lg:gap-3 xl:gap-5">
        <SiteLink
          href="/produits"
          className="flex h-16 w-full items-center justify-center rounded-full bg-[#C6A664] px-8 text-lg font-semibold text-[#2B2B2B] transition-all hover:bg-[#b99a58] active:scale-[0.98] lg:h-14 lg:w-auto lg:whitespace-nowrap lg:px-7 lg:text-base xl:px-8"
        >
          <T fr="Découvrir la collection" ar="اكتشف المجموعة" />
        </SiteLink>
        <SiteLink
          href={WHATSAPP_URL}
          target="_blank"
          className="hidden h-14 items-center justify-center rounded-full border-2 border-[#F5F1E8] px-7 xl:px-8 text-base font-semibold text-[#F5F1E8] transition-colors hover:bg-[#F5F1E8]/10 lg:flex"
        >
          <T fr="Commander" ar="اطلب" />
        </SiteLink>
      </div>
      </div>

      <img
        src="/assets/logo.png.png"
        alt=""
        width="104"
        height="104"
        loading="lazy"
        className="mt-6 h-26 w-26 object-contain [filter:drop-shadow(0_8px_14px_rgba(0,0,0,0.3))] lg:hidden"
      />

      <ul className="hidden w-full max-w-[28rem] grid-cols-2 gap-3 justify-self-end lg:grid xl:gap-4">
        {CARDS.map((c) => (
          <li key={c.slug}>
            <SiteLink
              href={`/produits/${c.slug}`}
              className="flex h-full flex-col items-center rounded-2xl border border-[#C6A664]/75 bg-[#41593A] px-3 py-1.5 text-center transition-all hover:-translate-y-1 hover:border-[#C6A664] hover:bg-[#496342]"
            >
              {/* a soft light behind the product keeps dark jars and bottles readable on olive */}
              <span className="flex h-24 w-full items-center justify-center bg-[radial-gradient(closest-side,rgba(245,241,232,0.32),rgba(245,241,232,0))] lg:h-21">
                <img src={`/assets/akal/${c.image}`} alt="" loading="lazy" className="h-full w-full object-contain [filter:drop-shadow(0_6px_8px_rgba(0,0,0,0.35))]" />
              </span>
              <bdi className="text-lg font-bold leading-6 text-[#C6A664] xl:text-xl xl:leading-7">{c.ar}</bdi>
              <span dir="ltr" className="text-sm font-medium text-[#F5F1E8]">{c.fr}</span>
            </SiteLink>
          </li>
        ))}
      </ul>
      </div>
    </div>
  );
}

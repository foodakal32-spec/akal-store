import { T } from "../components/i18n";
import SiteLink from "../components/site-link";

const font = "[font-family:Inter,_'Inter_Placeholder',_sans-serif]";

// Meilleures ventes still borrows the henna photo until there is a picture of the best sellers together.
const CATEGORIES = [
  { fr: "Produits de dattes", ar: "منتجات التمر", image: "date-sugar", href: "/produits/sucre-de-dattes" },
  { fr: "Aromates & épices", ar: "العطريات والتوابل", image: "mastic", href: "/produits/mastic-pur" },
  { fr: "Soins naturels", ar: "العناية الطبيعية", image: "rose-water", href: "/produits/eau-de-rose" },
  { fr: "Meilleures ventes", ar: "الأكثر مبيعاً", image: "henna", href: "#products" },
];

const STATS = [
  { value: "100%", valueAr: "100%", fr: "Naturel et sans additifs artificiels", ar: "طبيعي وبدون إضافات صناعية" },
  { value: "0", valueAr: "0", fr: "Conservateur ajouté", ar: "مواد حافظة مضافة" },
  { value: "0 DH", valueAr: "0 درهم", fr: "À payer avant de recevoir votre commande", ar: "تدفعها قبل استلام طلبك" },
];

/** "Shop by category": headline, four category cards and three figures. */
export default function KitchenSection() {
  return (
    <section className={`w-full ${font}`}>
      <div className="w-full bg-[#F5F1E8] px-10 py-14 max-lg:px-5 max-lg:py-10">
        <div className="mx-auto w-full max-w-337.5 text-start">
          <h2 className="relative inline-block pb-3 text-[2.5rem] font-bold leading-[2.9rem] tracking-[-1.4px] text-[#2B2B2B] max-lg:text-[1.875rem] max-lg:leading-9 max-lg:tracking-[-0.8px]">
            <T fr="Achetez par catégorie" ar="تسوّق حسب الفئة" />
            {/* hand-drawn gold underline */}
            <svg viewBox="0 0 600 14" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-x-1 bottom-0 h-3 w-[calc(100%-0.5rem)] text-[#C6A664]">
              <path d="M3 10C110 4 260 3 380 5s170 4 217 6" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
            </svg>
          </h2>
          <p className="mt-4 text-base text-[#2B2B2B] md:text-lg">
            <T fr="Du sucre de dattes à l'eau de rose, des produits choisis pour leur naturel." ar="من سكر التمر إلى ماء الورد، منتجات اخترناها لأنها طبيعية." />
          </p>
          <ul className="mt-9 grid grid-cols-4 gap-6 max-lg:grid-cols-2 max-lg:gap-3">
            {CATEGORIES.map((c) => (
              <li key={c.fr}>
                <SiteLink href={c.href} className="keep-dark group relative block aspect-square overflow-hidden rounded-2xl bg-[#EFE9DC]">
                  <img
                    src={`/assets/akal/photos/${c.image}.webp`}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(to_top,rgba(31,48,28,0.94)_0%,rgba(31,48,28,0.7)_24%,rgba(31,48,28,0)_55%)]" />
                  <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-6 max-lg:p-3.5">
                    <span className="text-[1.5rem] font-bold leading-7 tracking-[-0.6px] text-[#FFFFFF] max-lg:text-base max-lg:leading-5 max-lg:tracking-normal">
                      <T fr={c.fr} ar={c.ar} />
                    </span>
                    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-[#C6A664] transition-transform group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </span>
                </SiteLink>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* two plain hairlines, same as under the hero: one below the cards, one above best sellers */}
      <div className="w-full border-y border-[rgba(43,43,43,0.14)]">
        <ul className="mx-auto grid w-full max-w-337.5 grid-cols-3 gap-8 px-10 py-14 text-center max-md:grid-cols-1 max-md:gap-7 max-lg:px-5 max-lg:py-10">
          {STATS.map((s) => (
            <li key={s.fr} className="flex flex-col items-center gap-2">
              <span className="text-[3rem] font-bold leading-none tracking-[-1.5px] text-[#344E2F] max-lg:text-[2.25rem]">
                <T fr={s.value} ar={s.valueAr} />
              </span>
              <span className="text-base font-semibold text-[#344E2F] md:text-lg">
                <T fr={s.fr} ar={s.ar} />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

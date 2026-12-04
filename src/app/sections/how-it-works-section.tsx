import { ClipboardCheck, ShoppingBasket, Truck } from "lucide-react";
import { T } from "../components/i18n";

const font = "[font-family:Inter,_'Inter_Placeholder',_sans-serif]";

const STEPS = [
  {
    icon: ShoppingBasket,
    fr: "Choisissez vos produits",
    ar: "اختر منتجاتك",
    textFr: "Parcourez la boutique et ajoutez au panier vos produits naturels préférés.",
    textAr: "تصفّح المتجر وأضف إلى السلة منتجاتك الطبيعية المفضلة.",
  },
  {
    icon: ClipboardCheck,
    fr: "Passez votre commande",
    ar: "أرسل طلبك",
    textFr: "Remplissez vos coordonnées en quelques secondes, ou commandez directement sur WhatsApp.",
    textAr: "املأ بياناتك في ثوانٍ، أو اطلب مباشرة عبر واتساب.",
  },
  {
    icon: Truck,
    fr: "Recevez et payez à la livraison",
    ar: "استلم وادفع عند الاستلام",
    textFr: "Votre commande arrive chez vous : vous ne payez qu'à la réception.",
    textAr: "يصلك طلبك إلى باب بيتك، ولا تدفع إلا عند الاستلام.",
  },
];

/** "How to order": three steps, in the shop's olive and gold. */
export default function HowItWorksSection() {
  return (
    <section className={`w-full bg-[#F5F1E8] px-10 py-20 max-lg:px-5 max-lg:py-14 ${font}`} id="how-it-works">
      <div className="mx-auto w-full max-w-337.5 text-start">
        <h2 className="relative inline-block pb-3 text-[2.5rem] font-bold leading-[2.9rem] tracking-[-1.4px] text-[#2B2B2B] max-lg:text-[1.875rem] max-lg:leading-9 max-lg:tracking-[-0.8px]">
          <T fr="Commander, c'est simple" ar="الطلب سهل وبسيط" />
          {/* hand-drawn gold underline, as under "Achetez par catégorie" */}
          <svg viewBox="0 0 600 14" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-x-1 bottom-0 h-3 w-[calc(100%-0.5rem)] text-[#C6A664]">
            <path d="M3 10C110 4 260 3 380 5s170 4 217 6" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
          </svg>
        </h2>
        <p className="mt-4 text-base text-[#2B2B2B] md:text-lg">
          <T fr="Trois étapes, du panier jusqu'à votre porte." ar="ثلاث خطوات، من السلة حتى باب بيتك." />
        </p>

        <ol className="mt-10 grid grid-cols-3 gap-6 max-lg:gap-4 max-md:grid-cols-1">
          {STEPS.map((s, i) => (
            <li key={s.fr} className="keep-dark relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-[#C6A664]/60 bg-[#344E2F] p-8 max-lg:p-6">
              <span aria-hidden="true" className="absolute -top-4 end-5 text-[5.5rem] font-bold leading-none text-[#C6A664]/15">{i + 1}</span>
              <span className="relative flex h-14 w-14 items-center justify-center rounded-full border border-[#C6A664] text-[#C6A664]">
                <s.icon size={26} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <h3 className="relative text-2xl font-semibold leading-8 tracking-[-0.3px] text-[#F5F1E8] max-lg:text-xl">
                <T fr={s.fr} ar={s.ar} />
              </h3>
              <p className="relative text-base leading-7 text-[#F5F1E8]/90">
                <T fr={s.textFr} ar={s.textAr} />
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

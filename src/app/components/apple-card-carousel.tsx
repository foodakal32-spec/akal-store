"use client";

import * as React from "react";
import { ArrowUpRight, ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "./ui/button";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "./ui/carousel";
import SiteLink from "./site-link";
import { T, useLang, useT } from "./i18n";

const cards = [
  { id: "1", slug: "sucre-de-dattes", image: "photos/date-sugar-cut.webp", catFr: "Produits de dattes", catAr: "منتجات التمر", fr: "Sucre de dattes", ar: "سكر التمر" },
  { id: "2", slug: "sirop-de-dattes", image: "placeholder-cut.svg", catFr: "Produits de dattes", catAr: "منتجات التمر", fr: "Sirop de dattes", ar: "دبس التمر" },
  { id: "3", slug: "mastic-pur", image: "photos/mastic-cut.webp", catFr: "Aromates & épices", catAr: "العطريات والتوابل", fr: "Mastic pur", ar: "المسكة الحرة" },
  { id: "4", slug: "eau-de-rose", image: "photos/rose-water-cut.webp", catFr: "Soins naturels", catAr: "العناية الطبيعية", fr: "Eau de rose", ar: "ماء الورد" },
  { id: "5", slug: "henne-naturel", image: "photos/henna-cut.webp", catFr: "Soins naturels", catAr: "العناية الطبيعية", fr: "Henné aux herbes", ar: "الحنة بالأعشاب" },
  { id: "6", slug: "beurre-naturel", image: "placeholder-cut.svg", catFr: "Beurre & crèmes", catAr: "الزبدة والكريمات", fr: "Beurre naturel", ar: "الزبدة الطبيعية" },
];

/** Strip of product cards you drag or step through with the two arrows (Apple-style card carousel). */
const AppleCardCarousel = () => {
  const t = useT();
  const { lang } = useLang();
  const rtl = lang === "ar";
  const [api, setApi] = React.useState<CarouselApi>();
  const [canScrollPrev, setCanScrollPrev] = React.useState(false);
  const [canScrollNext, setCanScrollNext] = React.useState(true);

  React.useEffect(() => {
    if (!api) return;
    const update = () => {
      setCanScrollPrev(api.canScrollPrev());
      setCanScrollNext(api.canScrollNext());
    };
    update();
    api.on("select", update);
    api.on("reInit", update);
    return () => {
      api.off("select", update);
      api.off("reInit", update);
    };
  }, [api]);

  return (
    <div className="w-full py-5 sm:py-10">
      {/* Header */}
      <div className="mb-8 px-4 sm:mb-12 sm:px-8">
        <h2 className="text-3xl font-medium tracking-tight text-[#2B2B2B] sm:text-4xl lg:text-5xl">
          <T fr="Nos produits phares" ar="منتجاتنا المميزة" />
        </h2>
      </div>

      {/* Card Strip */}
      <Carousel setApi={setApi} opts={{ align: "start", dragFree: true, direction: rtl ? "rtl" : "ltr" }} className="w-full">
        <CarouselContent className="-ms-6 px-4 py-4 sm:px-8">
          {cards.map((card) => (
            <CarouselItem key={card.id} className="basis-auto ps-6">
              <SiteLink
                href={`/produits/${card.slug}`}
                draggable={false}
                className="keep-dark group relative flex h-115 w-70 flex-col justify-between overflow-hidden rounded-2xl border border-[#C6A664]/60 bg-[#344E2F] p-6 transition-transform duration-300 hover:scale-[1.02] sm:h-130 sm:w-80 sm:p-8 lg:h-150 lg:w-92.5"
              >
                <span aria-hidden="true" className="absolute inset-x-0 top-1/3 h-3/5 bg-[radial-gradient(closest-side,rgba(245,241,232,0.3),rgba(245,241,232,0))]" />
                <img
                  src={`/assets/akal/${card.image}`}
                  alt={card.fr}
                  draggable={false}
                  loading="lazy"
                  className="absolute inset-x-6 bottom-14 top-[34%] h-[calc(66%-3.5rem)] w-[calc(100%-3rem)] object-contain [filter:drop-shadow(0_10px_14px_rgba(0,0,0,0.35))]"
                />
                <span className="relative z-10 flex flex-col gap-3 text-[#F5F1E8] sm:gap-4">
                  <span className="text-sm font-medium text-[#C6A664] sm:text-base">
                    <T fr={card.catFr} ar={card.catAr} />
                  </span>
                  <span className="text-2xl font-medium leading-tight tracking-tight sm:text-3xl">
                    <T fr={card.fr} ar={card.ar} />
                  </span>
                </span>

                <span className="relative z-10 flex justify-end">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F5F1E8] shadow-xs">
                    <ArrowUpRight className="h-4 w-4 text-[#2B2B2B] transition-transform duration-300 will-change-transform group-hover:rotate-45 rtl:-scale-x-100" />
                  </span>
                </span>
              </SiteLink>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      {/* Bottom-right controls */}
      <div className="mt-6 flex justify-end gap-2 px-4 sm:px-8">
        <Button
          variant="outline"
          size="icon"
          onClick={() => api?.scrollPrev()}
          disabled={!canScrollPrev}
          aria-label={t("Précédent", "السابق")}
          className="h-10 w-10 rounded-full shadow-xs"
        >
          <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={() => api?.scrollNext()}
          disabled={!canScrollNext}
          aria-label={t("Suivant", "التالي")}
          className="h-10 w-10 rounded-full shadow-xs"
        >
          <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
        </Button>
      </div>
    </div>
  );
};

export default AppleCardCarousel;

"use client";

import * as React from "react";
import useEmblaCarousel, { type UseEmblaCarouselType } from "embla-carousel-react";
import { cn } from "../../../lib/utils";

export type CarouselApi = UseEmblaCarouselType[1];
type Options = NonNullable<Parameters<typeof useEmblaCarousel>[0]>;

type CarouselProps = React.HTMLAttributes<HTMLDivElement> & {
  opts?: Options;
  setApi?: (api: CarouselApi) => void;
};

const CarouselContext = React.createContext<{ viewport: UseEmblaCarouselType[0] } | null>(null);

/** Carousel in the shadcn style, built on Embla: drag, wheel-free, keyboard arrows. */
export function Carousel({ opts, setApi, className, children, ...props }: CarouselProps) {
  const [viewport, api] = useEmblaCarousel(opts);

  React.useEffect(() => {
    if (api && setApi) setApi(api);
  }, [api, setApi]);

  return (
    <CarouselContext.Provider value={{ viewport }}>
      <div role="region" aria-roledescription="carousel" className={cn("relative", className)} {...props}>
        {children}
      </div>
    </CarouselContext.Provider>
  );
}

export function CarouselContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  const context = React.useContext(CarouselContext);
  if (!context) throw new Error("CarouselContent must be inside <Carousel>");
  return (
    <div ref={context.viewport} className="overflow-hidden">
      <div className={cn("flex", className)} {...props} />
    </div>
  );
}

export function CarouselItem({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div role="group" aria-roledescription="slide" className={cn("min-w-0 shrink-0 grow-0", className)} {...props} />;
}

"use client";

import { useT } from "./i18n";
import { AMOUNT_TOKEN, announcementList, useStoreSettings } from "../../lib/store-settings";

const font = "[font-family:Inter,_'Inter_Placeholder',_sans-serif]";

/** Scrolling bar of shop messages shown above the top navigation. */
export default function AnnouncementBar({ className = "" }: { className?: string }) {
  const t = useT();
  const settings = useStoreSettings();
  const { announcement, shippingFee, freeShippingFrom: from } = settings;
  const alwaysFree = shippingFee === 0 || from === 0;
  let saidFree = false;
  const messages = announcementList(settings).flatMap(({ fr, ar }) => {
    // one language is enough, it is then shown in both
    const text = t(fr.trim() || ar.trim(), ar.trim() || fr.trim());
    if (!text.includes(AMOUNT_TOKEN)) return text ? [text] : [];
    if (!alwaysFree) return [text.split(AMOUNT_TOKEN).join(String(from))];
    // with no threshold to quote, the messages that name it become one plain line
    if (saidFree) return [];
    saidFree = true;
    return [t("Livraison offerte", "التوصيل مجاني")];
  });

  if (!announcement || !messages.length) return null;

  // Two identical halves: sliding the track by one half loops without a jump.
  // Each half lists the messages twice so it stays wider than a large screen.
  return (
    <div className={`announce ${className}`} dir="ltr" role="note" aria-label={messages.join(" • ")}>
      <div className="announce__track" aria-hidden="true">
        {[0, 1].map((half) => (
          <div key={half} className="announce__half">
            {[...messages, ...messages].map((message, i) => (
              <span key={i} className={`announce__item ${font}`}>
                <bdi>{message}</bdi>
                <span className="announce__dot">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

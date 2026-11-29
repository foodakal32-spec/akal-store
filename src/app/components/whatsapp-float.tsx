"use client";

import { usePathname } from "next/navigation";
import { WhatsAppIcon } from "./brand-icons";
import { useT } from "./i18n";
import { useStoreSettings } from "../../lib/store-settings";
import { WHATSAPP_URL } from "../product-data";

/** WhatsApp button that stays at the bottom right of the screen (in Arabic too). Not shown in the admin area. */
export default function WhatsAppFloat() {
  const t = useT();
  const pathname = usePathname();
  const { whatsappFloat } = useStoreSettings();
  if (!whatsappFloat || pathname?.startsWith("/admin")) return null;
  const label = t("Discuter avec AKAL sur WhatsApp", "تحدث مع أكال على واتساب");

  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className="fixed right-4 bottom-[calc(2.5rem+env(safe-area-inset-bottom))] z-60 flex h-15 w-15 shrink-0 items-center justify-center rounded-full bg-[#4DC95F] shadow-[0_6px_16px_rgba(0,0,0,0.28)] transition-transform duration-200 hover:scale-110 active:scale-95 lg:right-6 lg:bottom-12 lg:h-16 lg:w-16"
    >
      <WhatsAppIcon bodyColor="#4DC95F" className="h-[68%] w-[68%]" />
    </a>
  );
}

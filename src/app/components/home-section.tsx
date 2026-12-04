"use client";

import type { ReactNode } from "react";
import { useStoreSettings } from "../../lib/store-settings";
import { isSectionShown } from "../../lib/home-sections";

/** Shows its content unless the dashboard has hidden this section (see src/lib/home-sections.ts). */
export default function HomeSection({ id, children }: { id: string; children: ReactNode }) {
  const { hiddenSections } = useStoreSettings();
  return isSectionShown(hiddenSections, id) ? <>{children}</> : null;
}

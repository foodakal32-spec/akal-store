"use client";

import { useSearchParams } from "next/navigation";
import LiveProduct from "./live-product";

export default function QueryProduct() {
  return <LiveProduct slug={useSearchParams().get("p") ?? ""} />;
}

"use client";

import ProductTile from "./product-tile";
import { useProducts } from "../../lib/store-products";

/** One tile per product on sale; `asItems` wraps each in an <li>, for a list. */
export default function ProductList({ asItems = false }: { asItems?: boolean }) {
  const { products } = useProducts();
  return products.map((p) => (asItems ? <li key={p.slug}><ProductTile product={p} /></li> : <ProductTile key={p.slug} product={p} />));
}

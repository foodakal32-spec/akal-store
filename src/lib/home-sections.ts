// The sections of the home page that the dashboard can show or hide ("Sections de la page" in the shop properties).
//
// To add a NEW section by code:
//   1. build it as a component (src/app/sections/...);
//   2. add one entry here: a short id, its name in Arabic and French, and a hint;
//   3. in src/app/page.tsx put it in the layout, wrapped like the others: <HomeSection id="..."><Component /></HomeSection>.
// It then gets its own show/hide switch in the dashboard, with nothing else to change.
//
// The hero (it holds the menu) and the footer are not here: they always show.

export type HomeSectionInfo = { id: string; ar: string; fr: string; hintAr: string; hintFr: string };

export const HOME_SECTIONS: HomeSectionInfo[] = [
  { id: "categories", ar: "التسوّق حسب الفئة", fr: "Achetez par catégorie", hintAr: "أربع بطاقات للفئات تحت الواجهة.", hintFr: "Les quatre cartes de catégories sous la bannière." },
  { id: "bestsellers", ar: "الأكثر مبيعاً", fr: "Best-sellers", hintAr: "صف المنتجات القابل للتمرير.", hintFr: "La rangée de produits à faire défiler." },
  { id: "howto", ar: "كيف تطلب", fr: "Comment commander", hintAr: "ثلاث خطوات من السلة إلى الاستلام.", hintFr: "Trois étapes, du panier à la livraison." },
  { id: "reviews", ar: "آراء الزبائن", fr: "Avis des clients", hintAr: "بطاقات التقييمات.", hintFr: "Les cartes d’avis." },
  { id: "instagram", ar: "قسم إنستغرام", fr: "Section Instagram", hintAr: "الصورة الكبيرة مع زر إنستغرام.", hintFr: "La grande image avec le bouton Instagram." },
];

export const isSectionShown = (hidden: readonly string[], id: string) => !hidden.includes(id);

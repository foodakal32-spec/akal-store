import { T } from "../components/i18n";
import ProductRow from "../components/product-row";
import ProductList from "../components/product-list";
/** Best sellers: every product in one row that scrolls sideways. */
export default function ProductGridSection() {
  return (
    <div className="w-full flex relative py-25 px-10 flex-col justify-start items-center content-center shrink-0 overflow-clip max-lg:py-20 max-lg:px-5 2xl:py-30 2xl:px-15" data-cid="n77" id="products">
      <div className="w-full max-w-337.5 flex relative flex-col justify-start items-start content-start shrink-0 gap-12 max-lg:gap-8" data-cid="n78">
        <ProductRow
          heading={
            <h1 className="block text-white [font-family:Inter,_'Inter_Placeholder',_sans-serif] text-[2.5rem] font-bold leading-[2.75rem] tracking-[-1.56px] [font-feature-settings:'blwf',_'cv03',_'cv04',_'cv09',_'cv11'] max-lg:text-[1.875rem] max-lg:leading-9 max-lg:tracking-[-1.2px] 2xl:text-[4rem] 2xl:leading-[4.1875rem] 2xl:tracking-[-1.92px]" data-cid="n81" data-component="heading" dir="auto">
              <T fr={"Best-sellers"} ar={"الأكثر مبيعاً"} />
            </h1>
          }
        >
          <ProductList asItems />
        </ProductRow>
      </div>
    </div>
  );
}

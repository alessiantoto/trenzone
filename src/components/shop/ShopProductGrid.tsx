"use client";

import { useState, useMemo } from "react";
import { Product } from "@/lib/api";
import { ProductCard } from "@/components/product/ProductCard";
import { Dumbbell, Zap, ShieldCheck, ArrowUpDown, ChevronDown } from "lucide-react";
import { useLocale } from "next-intl";

interface ShopProductGridProps {
  products: Product[];
  dark?: boolean;
}

type SortKey = "default" | "price_asc" | "price_desc";

function priceOf(p: Product): number {
  if (typeof p.price === "number") return p.price;
  const v = p.price?.ron ?? p.price?.RON ?? Object.values(p.price || {})[0];
  return Number(v) || 0;
}

export function ShopProductGrid({ products, dark = true }: ShopProductGridProps) {
  const locale = useLocale();
  const isRo = locale === "ro";
  const [sort, setSort] = useState<SortKey>("default");

  const filteredProducts = useMemo(() => {
    if (sort === "default") return products;
    const arr = [...products];
    arr.sort((a, b) => (sort === "price_asc" ? priceOf(a) - priceOf(b) : priceOf(b) - priceOf(a)));
    return arr;
  }, [products, sort]);

  const options: Array<{ id: SortKey; label: string }> = [
    { id: "default", label: isRo ? "Recomandate" : "Featured" },
    { id: "price_asc", label: isRo ? "Preț: crescător" : "Price: low to high" },
    { id: "price_desc", label: isRo ? "Preț: descrescător" : "Price: high to low" },
  ];

  return (
    <div className="flex flex-col gap-6 sm:gap-8 md:gap-10">
      {products.length > 1 && (
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            {products.length} {isRo ? "produse" : "products"}
          </span>
          <label className="relative inline-flex items-center">
            <ArrowUpDown className="absolute left-3 w-3.5 h-3.5 text-[#e32f8c] pointer-events-none" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              aria-label={isRo ? "Sortează produsele" : "Sort products"}
              className="appearance-none cursor-pointer bg-zinc-900/80 text-white text-[11px] sm:text-xs font-black uppercase tracking-wider border border-white/10 hover:border-white/30 rounded-full pl-9 pr-9 py-2.5 outline-none focus:border-[#e32f8c] transition-colors"
            >
              {options.map((o) => (
                <option key={o.id} value={o.id} className="bg-zinc-900 normal-case">
                  {o.label}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 w-3.5 h-3.5 text-zinc-400 pointer-events-none" />
          </label>
        </div>
      )}

      {filteredProducts.length > 0 && (
        <div
          className={`grid grid-cols-2 ${
            filteredProducts.length <= 2
              ? "sm:grid-cols-2 max-w-2xl mx-auto w-full"
              : "sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
          } gap-3 sm:gap-4 md:gap-6 ${
            filteredProducts.length === 1 ? "max-w-xs mx-auto w-full" : ""
          }`}
        >
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} priority={true} dark={dark} />
          ))}
        </div>
      )}

      {/* â•â•â• 3 TRUST / QUALITY GUARANTEES â•â•â• */}
      <div className="w-full max-w-4xl mx-auto grid grid-cols-3 gap-2 sm:gap-4 text-center">
        <div className="flex flex-col items-center justify-center p-3 sm:p-4 rounded-2xl bg-zinc-900/60 border border-white/5 hover:border-[#e32f8c]/30 transition-colors">
          <Dumbbell className="w-4 h-4 text-[#e32f8c] mb-1.5" />
          <span className="text-[10px] sm:text-xs font-black uppercase text-white tracking-tight leading-snug">
            {isRo ? 'CALITATE PREMIUM' : 'HEAVY-DUTY BUILD'}
          </span>
          <span className="text-[9px] sm:text-[11px] text-zinc-400 font-medium mt-0.5 leading-snug">
            {isRo ? 'Materiale groase, durabile' : 'Built to outlast heavy cycles'}
          </span>
        </div>
        <div className="flex flex-col items-center justify-center p-3 sm:p-4 rounded-2xl bg-zinc-900/60 border border-white/5 hover:border-[#e32f8c]/30 transition-colors">
          <Zap className="w-4 h-4 text-[#e32f8c] mb-1.5" />
          <span className="text-[10px] sm:text-xs font-black uppercase text-white tracking-tight leading-snug">
            {isRo ? 'TESTAT PE 200KG+' : 'TESTED AT 200KG+'}
          </span>
          <span className="text-[9px] sm:text-[11px] text-zinc-400 font-medium mt-0.5 leading-snug">
            {isRo ? 'Suport real la greutÄƒÈ›i mari' : 'Proven on serious lifts'}
          </span>
        </div>
        <div className="flex flex-col items-center justify-center p-3 sm:p-4 rounded-2xl bg-zinc-900/60 border border-white/5 hover:border-[#e32f8c]/30 transition-colors">
          <ShieldCheck className="w-4 h-4 text-[#e32f8c] mb-1.5" />
          <span className="text-[10px] sm:text-xs font-black uppercase text-white tracking-tight leading-snug">
            {isRo ? 'CALITATE VERIFICATÄ‚' : 'QUALITY GUARANTEED'}
          </span>
          <span className="text-[9px] sm:text-[11px] text-zinc-400 font-medium mt-0.5 leading-snug">
            {isRo ? 'CusÄƒturi ranforsate Â· Retur 30 zile' : 'Reinforced build Â· 30d return'}
          </span>
        </div>
      </div>
    </div>
  );
}

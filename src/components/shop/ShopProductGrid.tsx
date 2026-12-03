"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { Product } from "@/lib/api";
import { ProductCard } from "@/components/product/ProductCard";
import { Dumbbell, Zap, ShieldCheck, ArrowUpDown, ChevronDown, Check } from "lucide-react";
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
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const filteredProducts = useMemo(() => {
    if (sort === "default") return products;
    const arr = [...products];
    arr.sort((a, b) => (sort === "price_asc" ? priceOf(a) - priceOf(b) : priceOf(b) - priceOf(a)));
    return arr;
  }, [products, sort]);

  const options: Array<{ id: SortKey; label: string; short: string }> = [
    { id: "default", label: isRo ? "Recomandate" : "Featured", short: isRo ? "Recomandate" : "Featured" },
    { id: "price_asc", label: isRo ? "Preț: crescător" : "Price: low to high", short: isRo ? "Preț ↑" : "Price ↑" },
    { id: "price_desc", label: isRo ? "Preț: descrescător" : "Price: high to low", short: isRo ? "Preț ↓" : "Price ↓" },
  ];

  const current = options.find((o) => o.id === sort)!;

  return (
    <div className="flex flex-col gap-6 sm:gap-8 md:gap-10">
      {products.length > 1 && (
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/5">
          <span className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.15em] text-zinc-500">
            <span className="text-white">{products.length}</span> {isRo ? "produse" : "products"}
          </span>
          <div ref={boxRef} className="relative">
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-haspopup="listbox"
              aria-expanded={open}
              className={`group flex items-center gap-2 rounded-full border px-4 py-2.5 text-[11px] sm:text-xs font-black uppercase tracking-wider text-white bg-zinc-900/80 backdrop-blur transition-all duration-200 active:scale-[0.98] cursor-pointer ${
                open ? "border-[#e32f8c] shadow-[0_0_20px_rgba(227,47,140,0.3)]" : "border-white/10 hover:border-white/30"
              }`}
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-[#e32f8c]" />
              <span className="text-zinc-400 font-bold normal-case tracking-normal hidden sm:inline">{isRo ? "Sortează:" : "Sort:"}</span>
              <span>{current.short}</span>
              <ChevronDown className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
            </button>
            <div
              role="listbox"
              className={`absolute right-0 top-full mt-2 z-30 min-w-[220px] origin-top-right rounded-2xl border border-white/10 bg-zinc-950/95 backdrop-blur-xl p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.6)] transition-all duration-200 ease-out ${
                open ? "opacity-100 scale-100 translate-y-0 pointer-events-auto" : "opacity-0 scale-95 -translate-y-1 pointer-events-none"
              }`}
            >
              {options.map((o) => {
                const active = o.id === sort;
                return (
                  <button
                    key={o.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => { setSort(o.id); setOpen(false); }}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                      active ? "bg-[#e32f8c]/15 text-[#e32f8c]" : "text-zinc-300 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {o.label}
                    {active && <Check className="w-3.5 h-3.5" />}
                  </button>
                );
              })}
            </div>
          </div>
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


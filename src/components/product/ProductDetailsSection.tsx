"use client";

import type { Product } from "@/lib/api";
import { CheckCircle2, Flame, FlaskConical, Info, Layers, ShieldAlert, Sparkles, Target, Zap } from "lucide-react";

interface ProductDetailsSectionProps {
  product: Product;
  locale: string;
}

interface CustomDetailSection {
  title?: { ro?: string; en?: string } | string;
  body?: { ro?: string; en?: string } | string;
}

interface IngredientRow {
  name?: { ro?: string; en?: string } | string;
  amount?: string;
  role?: { ro?: string; en?: string } | string;
}

interface ProductNutritionTable {
  enabled?: boolean;
  title?: { ro?: string; en?: string } | string;
  net_weight?: string;
  serving_size?: { ro?: string; en?: string } | string;
  servings_per_container?: { ro?: string; en?: string } | string;
  rows?: IngredientRow[];
  footnote?: { ro?: string; en?: string } | string;
}

function resolveLocalizedText(value: unknown, locale: string): string {
  if (!value) return "";
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.startsWith("{")) {
      try {
        const parsed = JSON.parse(trimmed);
        return resolveLocalizedText(parsed, locale);
      } catch {
        return trimmed;
      }
    }
    return trimmed;
  }
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const preferred = locale === "en" ? obj.en ?? obj.ro : obj.ro ?? obj.en;
    return typeof preferred === "string" ? preferred.trim() : "";
  }
  return "";
}

function resolveLocalizedList(value: unknown, locale: string): string[] {
  if (!value) return [];
  let parsed = value;
  if (typeof value === "string") {
    const rawStr = value.trim();
    try {
      parsed = JSON.parse(rawStr);
    } catch {
      return rawStr ? [rawStr] : [];
    }
  }
  if (Array.isArray(parsed)) {
    return parsed.map((item) => String(item || "").trim()).filter(Boolean);
  }
  if (typeof parsed === "object" && parsed !== null) {
    const obj = parsed as Record<string, unknown>;
    const list = locale === "en" ? obj.en ?? obj.ro : obj.ro ?? obj.en;
    if (Array.isArray(list)) {
      return list.map((item) => String(item || "").trim()).filter(Boolean);
    }
  }
  return [];
}

function parseTechnicalSpecs(rawSpecs: string): Array<{ label?: string; value: string }> {
  if (!rawSpecs) return [];
  return rawSpecs
    .split("|")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const colonIdx = part.indexOf(":");
      if (colonIdx > 0 && colonIdx < part.length - 1) {
        return {
          label: part.slice(0, colonIdx).trim(),
          value: part.slice(colonIdx + 1).trim(),
        };
      }
      return { value: part };
    });
}

export function ProductDetailsSection({ product, locale: rawLocale }: ProductDetailsSectionProps) {
  const locale = rawLocale === "en" ? "en" : "ro";
  const isRo = locale === "ro";

  const specsSummary: Record<string, unknown> =
    (product as any)?.specs_summary && typeof (product as any).specs_summary === "object"
      ? (product as any).specs_summary
      : {};

  const longDescription = resolveLocalizedText((product as any).long_description, locale);
  const advantages = resolveLocalizedList(product.advantages || (product as any).benefits, locale);
  const usageSigns = resolveLocalizedList(product.usage_signs, locale);
  const howToUse = resolveLocalizedText(specsSummary.how_to_use, locale);
  const rawSpecsText = resolveLocalizedText(
    locale === "en" ? specsSummary.en ?? specsSummary.ro : specsSummary.ro ?? specsSummary.en,
    locale
  );
  const parsedSpecs = parseTechnicalSpecs(rawSpecsText);

  const customSections: Array<{ title: string; body: string }> = Array.isArray(specsSummary.custom_sections)
    ? (specsSummary.custom_sections as CustomDetailSection[])
        .map((sec) => ({
          title: resolveLocalizedText(sec?.title, locale),
          body: resolveLocalizedText(sec?.body, locale),
        }))
        .filter((sec) => sec.title && sec.body)
    : [];

  const rawNutrition = specsSummary.nutrition_table as ProductNutritionTable | undefined;
  const nutritionRows = Array.isArray(rawNutrition?.rows)
    ? rawNutrition!.rows
        .map((r) => ({
          name: resolveLocalizedText(r?.name, locale),
          amount: String(r?.amount || "").trim(),
          role: resolveLocalizedText(r?.role, locale),
        }))
        .filter((r) => r.name)
    : [];
  const hasNutritionTable = rawNutrition?.enabled !== false && nutritionRows.length > 0;
  const nutritionTitle =
    resolveLocalizedText(rawNutrition?.title, locale) ||
    (isRo ? "Tabel Ingrediente & Compoziție" : "Ingredients & Formula Facts");
  const nutritionNetWeight = String(rawNutrition?.net_weight || "").trim();
  const nutritionServings = resolveLocalizedText(rawNutrition?.servings_per_container, locale);
  const nutritionServingSize = resolveLocalizedText(rawNutrition?.serving_size, locale);
  const nutritionFootnote = resolveLocalizedText(rawNutrition?.footnote, locale);

  const hasAnyContent =
    Boolean(longDescription) ||
    advantages.length > 0 ||
    usageSigns.length > 0 ||
    Boolean(howToUse) ||
    parsedSpecs.length > 0 ||
    customSections.length > 0 ||
    hasNutritionTable;

  if (!hasAnyContent) return null;

  return (
    <section id="product-details" className="relative z-10 w-full py-10 md:py-14">
      <div className="container mx-auto px-4 md:px-8 max-w-6xl space-y-6 sm:space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.22em] text-[#e32f8c] mb-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isRo ? "Performanță & Detalii Produs" : "Performance & Product Breakdown"}</span>
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black uppercase tracking-tight text-white font-[family-name:var(--font-oswald)]">
              {isRo ? "Cu ce te ajută și cum se folosește" : "How It Helps & How To Use It"}
            </h2>
          </div>
        </div>

        {/* Detailed Story / Mechanism Card */}
        {longDescription && (
          <div className="relative overflow-hidden rounded-3xl bg-zinc-900/75 border border-white/10 p-5 sm:p-7 shadow-[0_20px_50px_rgba(0,0,0,0.45)] backdrop-blur-md">
            <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-[#e32f8c]/10 blur-3xl pointer-events-none" />
            <div className="relative z-10 flex items-start gap-3.5 sm:gap-4">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#e32f8c]/15 border border-[#e32f8c]/35 flex items-center justify-center shrink-0">
                <Flame className="w-5 h-5 text-[#e32f8c]" />
              </div>
              <div className="space-y-1.5 min-w-0">
                <h3 className="text-sm sm:text-base font-black uppercase tracking-wider text-white">
                  {isRo ? "De ce face diferența la antrenament" : "Why It Elevates Your Training"}
                </h3>
                <p className="text-sm sm:text-[15px] text-zinc-300 leading-relaxed whitespace-pre-line">
                  {longDescription}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Advantages & Usage Scenarios Grid */}
        {(advantages.length > 0 || usageSigns.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            {advantages.length > 0 && (
              <div className="rounded-3xl bg-zinc-900/75 border border-white/10 hover:border-[#e32f8c]/30 transition-colors p-5 sm:p-7 shadow-xl backdrop-blur-md">
                <div className="flex items-center gap-3 mb-4 sm:mb-5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
                    <Zap className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 block">
                      {isRo ? "Beneficii Reale" : "Key Benefits"}
                    </span>
                    <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-white">
                      {isRo ? "Cu ce te ajută" : "What It Does For You"}
                    </h3>
                  </div>
                </div>
                <ul className="space-y-3">
                  {advantages.map((adv, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <CheckCircle2 className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-[#e32f8c] shrink-0 mt-0.5" />
                      <span className="text-sm text-zinc-200 font-medium leading-relaxed">{adv}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {usageSigns.length > 0 && (
              <div className="rounded-3xl bg-zinc-900/75 border border-white/10 hover:border-cyan-400/30 transition-colors p-5 sm:p-7 shadow-xl backdrop-blur-md">
                <div className="flex items-center gap-3 mb-4 sm:mb-5">
                  <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0">
                    <Target className="w-4 h-4 text-cyan-400" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-cyan-400 block">
                      {isRo ? "Scenarii de Utilizare" : "Best Used For"}
                    </span>
                    <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-white">
                      {isRo ? "Când este recomandat" : "Recommended Moments"}
                    </h3>
                  </div>
                </div>
                <ul className="space-y-3">
                  {usageSigns.map((sign, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <span className="w-5 h-5 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="text-sm text-zinc-200 font-medium leading-relaxed">{sign}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* How To Use / Safety Guide + Custom Sections */}
        {(howToUse || customSections.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            {howToUse && (
              <div
                className={
                  customSections.length === 0
                    ? "lg:col-span-2 rounded-3xl bg-gradient-to-br from-zinc-900/90 via-zinc-900/75 to-[#e32f8c]/[0.07] border border-[#e32f8c]/25 p-5 sm:p-7 shadow-xl"
                    : "rounded-3xl bg-gradient-to-br from-zinc-900/90 via-zinc-900/75 to-[#e32f8c]/[0.07] border border-[#e32f8c]/25 p-5 sm:p-7 shadow-xl"
                }
              >
                <div className="flex items-center gap-3 mb-3.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-4 h-4 text-amber-400" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-amber-400 block">
                      {isRo ? "Ghid Practic" : "Usage Guide"}
                    </span>
                    <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-white">
                      {isRo ? "Mod de utilizare & siguranță" : "How To Use & Safety"}
                    </h3>
                  </div>
                </div>
                <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-line">{howToUse}</p>
              </div>
            )}

            {customSections.map((sec, idx) => (
              <div
                key={`${sec.title}-${idx}`}
                className="rounded-3xl bg-zinc-900/75 border border-white/10 p-5 sm:p-7 shadow-xl backdrop-blur-md"
              >
                <div className="flex items-center gap-3 mb-3.5">
                  <div className="w-9 h-9 rounded-xl bg-[#e32f8c]/15 border border-[#e32f8c]/30 flex items-center justify-center shrink-0">
                    <Info className="w-4 h-4 text-[#e32f8c]" />
                  </div>
                  <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-white">
                    {sec.title}
                  </h3>
                </div>
                <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-line">{sec.body}</p>
              </div>
            ))}
          </div>
        )}

        {/* Supplement / Ingredients Facts Table */}
        {hasNutritionTable && (
          <div className="rounded-3xl bg-zinc-950/90 border-2 border-[#e32f8c]/35 overflow-hidden shadow-[0_20px_50px_rgba(227,47,140,0.12)]">
            <div className="px-5 sm:px-7 py-5 bg-gradient-to-r from-[#e32f8c]/15 via-zinc-900 to-zinc-950 border-b-4 border-white/85 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#e32f8c]/20 border border-[#e32f8c]/40 flex items-center justify-center shrink-0">
                  <FlaskConical className="w-5 h-5 text-[#e32f8c]" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#e32f8c] block">
                    {isRo ? "Informații Formulă" : "Supplement & Formula Facts"}
                  </span>
                  <h3 className="text-lg sm:text-xl font-black uppercase tracking-tight text-white">
                    {nutritionTitle}
                  </h3>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {nutritionNetWeight && (
                  <span className="px-3 py-1 rounded-full bg-white text-black text-xs font-black uppercase tracking-wider">
                    {isRo ? `Cantitate totală: ${nutritionNetWeight}` : `Net Weight: ${nutritionNetWeight}`}
                  </span>
                )}
                {nutritionServings && (
                  <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-zinc-200 text-xs font-bold">
                    {nutritionServings}
                  </span>
                )}
              </div>
            </div>

            {nutritionServingSize && (
              <div className="px-5 sm:px-7 py-2.5 bg-white/[0.03] border-b border-white/10 text-xs text-zinc-300 flex items-center justify-between gap-2 flex-wrap">
                <span className="font-bold uppercase tracking-wider text-zinc-400">
                  {isRo ? "Mod / Porție per utilizare:" : "Serving Size:"}
                </span>
                <span className="font-bold text-white">{nutritionServingSize}</span>
              </div>
            )}

            <div className="divide-y divide-white/10">
              <div className="grid grid-cols-12 px-5 sm:px-7 py-2.5 bg-white/[0.02] text-[10px] font-black uppercase tracking-widest text-zinc-400">
                <span className="col-span-6 sm:col-span-5">{isRo ? "Ingredient Activ" : "Active Component"}</span>
                <span className="col-span-6 sm:col-span-3 text-right sm:text-left">{isRo ? "Cantitate" : "Amount"}</span>
                <span className="hidden sm:block sm:col-span-4">{isRo ? "Rol / Efect" : "Function"}</span>
              </div>
              {nutritionRows.map((row, idx) => (
                <div
                  key={`${row.name}-${idx}`}
                  className="grid grid-cols-12 items-start gap-y-1 px-5 sm:px-7 py-3.5 text-sm hover:bg-white/[0.02] transition-colors"
                >
                  <div className="col-span-7 sm:col-span-5 font-bold text-white pr-3">
                    {row.name}
                    {row.role && (
                      <span className="block sm:hidden text-xs font-normal text-zinc-400 mt-0.5">
                        {row.role}
                      </span>
                    )}
                  </div>
                  <div className="col-span-5 sm:col-span-3 font-black text-[#e32f8c] text-right sm:text-left tabular-nums">
                    {row.amount || "—"}
                  </div>
                  <div className="hidden sm:block sm:col-span-4 text-xs text-zinc-300 leading-relaxed">
                    {row.role || "—"}
                  </div>
                </div>
              ))}
            </div>

            {nutritionFootnote && (
              <div className="px-5 sm:px-7 py-3 bg-white/[0.03] border-t-2 border-white/20 text-[11px] sm:text-xs text-zinc-400 leading-relaxed">
                {nutritionFootnote}
              </div>
            )}
          </div>
        )}

        {/* Technical Specifications Strip */}
        {parsedSpecs.length > 0 && (
          <div className="rounded-3xl bg-zinc-950/80 border border-white/10 p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <Layers className="w-4 h-4 text-[#e32f8c]" />
              <h3 className="text-xs sm:text-sm font-black uppercase tracking-widest text-zinc-300">
                {isRo ? "Specificații Tehnice" : "Technical Specifications"}
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {parsedSpecs.map((spec, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-white/[0.03] border border-white/10 px-4 py-3 flex flex-col gap-0.5"
                >
                  {spec.label && (
                    <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400">
                      {spec.label}
                    </span>
                  )}
                  <span className="text-xs sm:text-sm font-bold text-white">{spec.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

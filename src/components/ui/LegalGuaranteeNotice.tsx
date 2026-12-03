"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { ShieldCheck, X, ExternalLink } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useLocale } from "next-intl";
import { cn } from "@/lib/utils";

interface LegalGuaranteeNoticeProps {
  className?: string;
  variant?: "dark" | "light";
}

export function LegalGuaranteeNotice({
  className = "",
  variant = "dark",
}: LegalGuaranteeNoticeProps) {
  const locale = useLocale();
  const isEn = locale === "en";
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  const officialUrl = isEn
    ? "https://europa.eu/youreurope/citizens/consumers/shopping/guarantees/index_en.htm"
    : "https://europa.eu/youreurope/citizens/consumers/shopping/guarantees/index_ro.htm";

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          setIsOpen(true);
        }}
        className={cn(
          "inline-flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider px-3.5 py-2 rounded-xl border transition-all active:scale-[0.98] cursor-pointer",
          variant === "light"
            ? "bg-white border-zinc-300 text-zinc-700 hover:border-[#e32f8c] hover:text-[#e32f8c]"
            : "bg-white/[0.03] border-white/15 text-zinc-300 hover:border-[#e32f8c]/70 hover:text-[#e32f8c]",
          className
        )}
      >
        <ShieldCheck className="w-3.5 h-3.5 text-[#e32f8c] shrink-0" />
        <span>
          {isEn
            ? "Your legal guarantee rights"
            : "Drepturile tale privind garanția legală"}
        </span>
      </button>

      {mounted &&
        typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsOpen(false)}
                className="fixed inset-0 z-[999] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 16 }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-full max-w-2xl bg-zinc-950 border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-white"
                >
                  {/* Top Bar */}
                  <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-white/10">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#e32f8c] shrink-0" />
                      <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
                        {isEn
                          ? "EU Legal Guarantee Notice"
                          : "Notificare Armonizată — Garanția Legală"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      aria-label={isEn ? "Close" : "Închide"}
                      className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Notice Document */}
                  <div className="p-3 sm:p-5 overflow-y-auto flex-1 bg-zinc-900/50 flex items-center justify-center">
                    <div className="w-full rounded-xl bg-white p-2 sm:p-3 shadow-inner">
                      <div className="relative w-full aspect-[1000/1414] max-h-[62vh]">
                        <Image
                          src="/images/compliance/notificare-armonizata.png"
                          alt={
                            isEn
                              ? "Harmonised Legal Guarantee Notice"
                              : "Notificare Armonizată Garanție Legală"
                          }
                          fill
                          unoptimized
                          className="object-contain"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Footer CTA */}
                  <div className="px-4 sm:px-6 py-3.5 bg-zinc-950 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <span className="text-[11px] text-zinc-400 font-medium text-center sm:text-left">
                      {isEn
                        ? "Official European Union consumer guarantee portal."
                        : "Pentru mai multe detalii, accesează portalul oficial al Uniunii Europene."}
                    </span>
                    <a
                      href={officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 inline-flex items-center gap-1.5 bg-[#e32f8c] hover:bg-[#ff3b9e] text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-colors"
                    >
                      <span>Europa.eu / {isEn ? "Guarantees" : "Garanții"}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}

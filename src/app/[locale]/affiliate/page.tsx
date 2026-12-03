"use client";

import { useTranslations, useLocale } from "next-intl";
import { Link } from "@/i18n/routing";
import { useState, useMemo, useEffect, useRef, useSyncExternalStore } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, ChevronRight, Send, ArrowUpRight, Plus, X, Info, TrendingUp, AlertCircle, Loader2 } from "lucide-react";
import { submitAffiliateApplication } from "@/app/actions/affiliate";
import { LanguageFlagSvg } from "@/components/programs/LanguageFlagSvg";
import { useRegionStore } from "@/store/useRegionStore";
import { convertFromRon, FALLBACK_RATES, getProductPrice } from "@/utils/pricing";
import { isDigitalProgramItem } from "@/lib/programs";
import {
  formatMoneyInCurrency,
  normalizeDisplayCurrency,
} from "@/lib/affiliate-stats";

export default function AffiliatePage() {
  const t = useTranslations("Affiliate");
  const tShop = useTranslations("Shop");
  const locale = useLocale();
  const isRo = locale === 'ro';

  // Form State
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [socials, setSocials] = useState<string[]>(['']);
  const [preferredCode, setPreferredCode] = useState('');
  const [message, setMessage] = useState("");
  const [preferredLocale, setPreferredLocale] = useState<'ro'|'en'>(locale === 'en' ? 'en' : 'ro');
  const [loadedAt, setLoadedAt] = useState<number>(0);
  const [honeypot, setHoneypot] = useState("");
  const submittingRef = useRef(false);

  useEffect(() => {
    setLoadedAt(Date.now());
  }, []);

  useEffect(() => {
    setPreferredLocale(locale === 'en' ? 'en' : 'ro');
  }, [locale]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || status === "sending") return;
    const validSocials = socials.map((s) => s.trim()).filter((s) => s.length > 0);
    if (!lastName.trim() || !firstName.trim() || !email.trim() || validSocials.length === 0) {
      setErrorMessage(
        isRo
          ? "Te rugăm să completezi toate câmpurile obligatorii (Nume, Prenume, Email și cel puțin un link social)."
          : "Please fill in all required fields (First Name, Last Name, Email, and at least one social link)."
      );
      setStatus("error");
      return;
    }

    submittingRef.current = true;
    setStatus("sending");
    setErrorMessage("");
    try {
      const res = await submitAffiliateApplication({
        name: `${firstName.trim()} ${lastName.trim()}`,
        email: email.trim(),
        socials: validSocials,
        preferredCode: preferredCode.trim(),
        message,
        preferredLocale,
        honeypot,
        formLoadedAt: loadedAt
      });

      if (res.success) {
        setStatus("success");
        setLastName("");
        setFirstName("");
        setEmail("");
        setSocials(['']);
        setPreferredCode("");
        setMessage("");
      } else {
        setErrorMessage(res.error || (isRo ? "A apărut o eroare. Încearcă din nou." : "An error occurred. Please try again."));
        setStatus("error");
      }
    } catch (err: unknown) {
      console.error("Affiliate submission error:", err);
      const messageText = err instanceof Error ? err.message : "";
      setErrorMessage(messageText || (isRo ? "A apărut o eroare. Încearcă din nou." : "An error occurred. Please try again."));
      setStatus("error");
    } finally {
      submittingRef.current = false;
    }
  };

  return (
    <div className="bg-white text-zinc-900 min-h-screen overflow-x-hidden font-sans relative selection:bg-[#e32f8c] selection:text-white">
      {/* Subtle Ambient Gradients */}
      <div
        className="absolute top-0 right-0 w-[340px] sm:w-[500px] h-[340px] sm:h-[500px] pointer-events-none z-0"
        style={{ background: 'radial-gradient(circle, rgba(227, 47, 140,0.12) 0%, rgba(227, 47, 140,0) 70%)' }}
        aria-hidden="true"
      />
      <div
        className="absolute bottom-40 left-0 w-[280px] sm:w-[400px] h-[280px] sm:h-[400px] pointer-events-none z-0"
        style={{ background: 'radial-gradient(circle, rgba(227, 47, 140,0.07) 0%, rgba(227, 47, 140,0) 70%)' }}
        aria-hidden="true"
      />

      {/* Breadcrumb & Header */}
      <section className="container mx-auto px-4 md:px-6 pt-5 sm:pt-8 md:pt-12 pb-7 sm:pb-10 md:pb-12 relative z-10">
        <nav className="flex flex-wrap items-center gap-2 text-xs md:text-sm font-bold uppercase tracking-widest text-zinc-400 mb-3 sm:mb-4">
          <Link href="/" className="hover:text-black transition-colors py-1">{tShop('breadcrumb_home')}</Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="text-[#e32f8c]">{t('hero_tagline')}</span>
        </nav>
        
        <div className="max-w-4xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-heading font-black uppercase tracking-tighter text-black leading-[1.05] mb-3 sm:mb-4">
              {t('hero_title')}
            </h1>
            <p className="text-zinc-600 text-base md:text-xl font-medium max-w-2xl leading-relaxed mb-5 sm:mb-6">
              {t('hero_desc')}
            </p>
            <div className="flex flex-col sm:inline-flex sm:flex-row sm:items-center gap-2 sm:gap-3 p-3 sm:px-4 sm:py-2 rounded-2xl bg-zinc-50 border border-zinc-200 w-full sm:w-auto">
              <span className="text-xs sm:text-sm font-semibold text-zinc-600 text-center sm:text-left">
                {isRo ? 'Ești deja partener aprobat?' : 'Already an approved partner?'}
              </span>
              <Link
                href="/affiliate/login"
                className="min-h-11 inline-flex items-center justify-center sm:justify-start gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-zinc-200 hover:border-[#e32f8c]/60 font-black uppercase tracking-wider text-xs text-[#e32f8c] hover:text-black transition-all shadow-2xs"
              >
                <span>{isRo ? 'Autentifică-te în Dashboard' : 'Sign in to Dashboard'}</span>
                <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Main Content Grid */}
      <div className="container mx-auto px-4 md:px-6 mb-14 sm:mb-16 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 lg:gap-12 max-w-7xl mx-auto items-start">
          
          {/* Calculator Section */}
          <EarningsCalculator />

          {/* Form Section */}
          <section className="relative w-full order-1 lg:order-1">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="relative bg-white border border-zinc-200 rounded-2xl sm:rounded-[32px] p-5 sm:p-8 md:p-10 lg:p-12 overflow-hidden shadow-sm hover:shadow-md transition-shadow"
        >
          <div className="relative z-10">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black italic uppercase tracking-tighter mb-6 sm:mb-8 text-black">{t('form_title')}</h2>
            
            <AnimatePresence mode="wait">
              {status === 'success' ? (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="py-8 sm:py-12 text-center"
                >
                  <div className="bg-[#e32f8c]/10 border border-[#e32f8c]/20 rounded-2xl p-4 flex items-start gap-3 mb-8 text-left">
                    <Info className="w-5 h-5 text-[#e32f8c] shrink-0 mt-0.5" aria-hidden="true" />
                    <p className="text-sm font-medium text-slate-700 leading-relaxed">
                      {t('form_success_banner')}
                    </p>
                  </div>
                  <div className="w-20 h-20 sm:w-24 sm:h-24 bg-[#e32f8c]/10 border border-[#e32f8c]/30 rounded-full flex items-center justify-center mx-auto mb-6 sm:mb-8">
                    <CheckCircle2 className="w-10 h-10 sm:w-12 sm:h-12 text-[#e32f8c]" aria-hidden="true" />
                  </div>
                  <p className="text-xl sm:text-2xl font-black uppercase tracking-tight mb-2 text-black">{t('form_success')}</p>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-6">
                    <Link
                      href="/affiliate/login"
                      className="min-h-11 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 text-white text-xs font-black uppercase tracking-wider hover:bg-[#e32f8c] transition-colors"
                    >
                      <span>{isRo ? 'Portal Parteneri' : 'Partner Login'}</span>
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                    <button 
                      type="button"
                      onClick={() => setStatus('idle')}
                      className="min-h-11 px-4 py-2.5 text-zinc-600 text-xs font-black uppercase tracking-widest hover:text-[#e32f8c] transition-colors cursor-pointer"
                    >
                      {t('form_submit_another')}
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.form 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onSubmit={handleSubmit}
                  className="space-y-5 sm:space-y-6"
                >
                  {/* Anti-Bot Honeypot (Invisible to real humans) */}
                  <div className="sr-only" style={{ display: 'none', position: 'absolute', left: '-9999px', opacity: 0, height: 0, width: 0, pointerEvents: 'none' }} aria-hidden="true">
                    <label htmlFor="affiliate_company">Company</label>
                    <input 
                      type="text" 
                      id="affiliate_company" 
                      name="affiliate_company" 
                      tabIndex={-1} 
                      autoComplete="off" 
                      value={honeypot} 
                      onChange={(e) => setHoneypot(e.target.value)} 
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                    <div className="space-y-1.5 sm:space-y-2">
                      <label htmlFor="aff-last-name" className="block text-[10px] font-black uppercase tracking-widest text-zinc-700 ml-1">{t('form_last_name')}</label>
                      <input 
                        id="aff-last-name"
                        name="lastName"
                        required
                        autoComplete="family-name"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder={t('form_last_name_placeholder')}
                        className="w-full h-12 bg-zinc-50 border border-zinc-200 rounded-2xl px-4 sm:px-5 text-base sm:text-sm focus:outline-none focus:border-[#e32f8c] focus:ring-2 focus:ring-[#e32f8c]/20 transition-all font-medium placeholder:text-zinc-500 text-black" 
                      />
                    </div>
                    <div className="space-y-1.5 sm:space-y-2">
                      <label htmlFor="aff-first-name" className="block text-[10px] font-black uppercase tracking-widest text-zinc-700 ml-1">{t('form_first_name')}</label>
                      <input 
                        id="aff-first-name"
                        name="firstName"
                        required
                        autoComplete="given-name"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder={t('form_first_name_placeholder')}
                        className="w-full h-12 bg-zinc-50 border border-zinc-200 rounded-2xl px-4 sm:px-5 text-base sm:text-sm focus:outline-none focus:border-[#e32f8c] focus:ring-2 focus:ring-[#e32f8c]/20 transition-all font-medium placeholder:text-zinc-500 text-black" 
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-1.5 sm:space-y-2">
                    <label htmlFor="aff-email" className="block text-[10px] font-black uppercase tracking-widest text-zinc-700 ml-1">{t('form_email')}</label>
                    <input 
                      id="aff-email"
                      name="email"
                      required
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t('form_email_placeholder')}
                      className="w-full h-12 bg-zinc-50 border border-zinc-200 rounded-2xl px-4 sm:px-5 text-base sm:text-sm focus:outline-none focus:border-[#e32f8c] focus:ring-2 focus:ring-[#e32f8c]/20 transition-all font-medium placeholder:text-zinc-500 text-black" 
                    />
                  </div>
                  
                  <div className="space-y-1.5 sm:space-y-2">
                    <label htmlFor="aff-social-0" className="block text-[10px] font-black uppercase tracking-widest text-zinc-700 ml-1">{t('form_social')}</label>
                    <div className="space-y-2.5 sm:space-y-3">
                      {socials.map((social, index) => (
                        <div key={index} className="relative flex items-center gap-2">
                          <div className="relative flex-1 min-w-0">
                            <input 
                              id={`aff-social-${index}`}
                              required={index === 0}
                              type="text"
                              inputMode="url"
                              autoCapitalize="none"
                              autoCorrect="off"
                              spellCheck={false}
                              value={social}
                              onChange={(e) => {
                                const newSocials = [...socials];
                                newSocials[index] = e.target.value;
                                setSocials(newSocials);
                              }}
                              placeholder={t('form_social_placeholder')}
                              className="w-full h-12 bg-zinc-50 border border-zinc-200 rounded-2xl pl-4 sm:pl-5 pr-11 text-base sm:text-sm focus:outline-none focus:border-[#e32f8c] focus:ring-2 focus:ring-[#e32f8c]/20 transition-all font-medium placeholder:text-zinc-500 text-black"
                            />
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                               <ArrowUpRight className="w-4 h-4 text-zinc-400" aria-hidden="true" />
                            </div>
                          </div>
                          {socials.length > 1 && (
                            <button
                              type="button"
                              aria-label={isRo ? 'Elimină linkul' : 'Remove link'}
                              onClick={() => setSocials(socials.filter((_, i) => i !== index))}
                              className="w-12 h-12 shrink-0 flex items-center justify-center rounded-2xl bg-zinc-50 border border-zinc-200 text-zinc-500 hover:text-red-500 hover:border-red-200 hover:bg-red-50 transition-all cursor-pointer"
                            >
                              <X className="w-5 h-5" />
                            </button>
                          )}
                        </div>
                      ))}
                      {socials.length < 5 && (
                        <button
                          type="button"
                          onClick={() => setSocials([...socials, ''])}
                          className="inline-flex items-center gap-2 min-h-11 px-3 py-2 rounded-xl text-xs font-bold uppercase tracking-wider text-zinc-600 hover:text-[#e32f8c] hover:bg-[#e32f8c]/5 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" /> {t('form_add_social')}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Preferred Language */}
                  <div className="space-y-1.5 sm:space-y-2">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-700 ml-1">
                      {t('form_preferred_language')}
                    </label>

                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3" role="radiogroup" aria-label={t('form_preferred_language')}>
                      {([
                        { code: 'ro' as const, label: t('form_lang_ro'), isEnglish: false },
                        { code: 'en' as const, label: t('form_lang_en'), isEnglish: true },
                      ]).map((opt) => {
                        const selected = preferredLocale === opt.code;
                        return (
                          <div
                            key={opt.code}
                            role="radio"
                            aria-checked={selected}
                            tabIndex={0}
                            onClick={() => setPreferredLocale(opt.code)}
                            onKeyDown={(e) => {
                              if (e.key === ' ' || e.key === 'Enter') {
                                e.preventDefault();
                                setPreferredLocale(opt.code);
                              }
                            }}
                            className={`relative flex items-center gap-2.5 sm:gap-3 min-h-12 px-3 sm:px-4 py-3 rounded-2xl border-2 cursor-pointer transition-all duration-200 select-none group active:scale-[0.99] ${
                              selected
                                ? 'border-[#e32f8c] bg-[#e32f8c]/5 shadow-[0_0_20px_rgba(227,47,140,0.12)]'
                                : 'border-zinc-200 bg-zinc-50/70 hover:border-zinc-300 hover:bg-zinc-50'
                            }`}
                          >
                            <input
                              type="radio"
                              name="preferredLocale"
                              value={opt.code}
                              checked={selected}
                              onChange={() => setPreferredLocale(opt.code)}
                              className="sr-only"
                              aria-hidden="true"
                              tabIndex={-1}
                            />
                            <div
                              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all duration-200 bg-white ${
                                selected
                                  ? 'border-[#e32f8c] shadow-xs'
                                  : 'border-zinc-300 group-hover:border-zinc-400'
                              }`}
                            >
                              <div
                                className={`w-2.5 h-2.5 rounded-full bg-[#e32f8c] transition-transform duration-200 ${
                                  selected ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
                                }`}
                              />
                            </div>

                            <div className="flex items-center gap-2 min-w-0">
                              <LanguageFlagSvg isEnglish={opt.isEnglish} className="w-6 h-4 shrink-0" />
                              <span
                                className={`text-sm tracking-tight leading-none transition-colors truncate ${
                                  selected ? 'font-black text-black' : 'font-bold text-zinc-700 group-hover:text-black'
                                }`}
                              >
                                {opt.label}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5 sm:space-y-2">
                    <label htmlFor="aff-preferred-code" className="block text-[10px] font-black uppercase tracking-widest text-zinc-700 ml-1">{t('form_preferred_code')}</label>
                    <input 
                      id="aff-preferred-code"
                      name="preferredCode"
                      type="text"
                      autoCapitalize="characters"
                      autoCorrect="off"
                      spellCheck={false}
                      value={preferredCode}
                      onChange={(e) => setPreferredCode(e.target.value.toUpperCase())}
                      placeholder={t('form_preferred_code_placeholder')}
                      className="w-full h-12 bg-zinc-50 border border-zinc-200 rounded-2xl px-4 sm:px-5 text-base sm:text-sm focus:outline-none focus:border-[#e32f8c] focus:ring-2 focus:ring-[#e32f8c]/20 transition-all font-medium placeholder:text-zinc-500 text-black uppercase" 
                    />
                    <p className="text-[11px] text-zinc-500 font-medium ml-1">{t('form_preferred_code_desc')}</p>
                  </div>

                  <div className="space-y-1.5 sm:space-y-2">
                    <label htmlFor="aff-message" className="block text-[10px] font-black uppercase tracking-widest text-zinc-700 ml-1">{t('form_audience')}</label>
                    <textarea 
                      id="aff-message"
                      name="message"
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={t('form_message')}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-2xl px-4 sm:px-5 py-3.5 text-base sm:text-sm focus:outline-none focus:border-[#e32f8c] focus:ring-2 focus:ring-[#e32f8c]/20 transition-all font-medium placeholder:text-zinc-500 text-black resize-none" 
                    />
                  </div>

                  <button 
                    type="submit"
                    disabled={status === 'sending'}
                    className="w-full min-h-13 bg-[#e32f8c] hover:bg-[#c41a72] text-white py-4 sm:py-5 rounded-2xl font-black uppercase tracking-[0.18em] text-xs sm:text-sm transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2.5 shadow-[0_0_20px_rgba(227,47,140,0.3)] mt-6 cursor-pointer"
                  >
                    {status === 'sending' ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                        <span>{t('form_button_sending')}</span>
                      </>
                    ) : (
                      <>
                        <span>{t('form_button')}</span>
                        <Send className="w-4 h-4" aria-hidden="true" />
                      </>
                    )}
                  </button>

                  {status === 'error' && (
                    <div role="alert" className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-2.5 text-red-700 text-xs sm:text-sm font-bold mt-4 shadow-2xs leading-relaxed">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{errorMessage || t('form_error_generic')}</span>
                    </div>
                  )}
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
          </section>
        </div>
      </div>
    </div>
  );
}

interface CalculatorProduct {
  id?: string;
  slug?: string;
  is_active?: boolean;
  is_digital?: boolean;
  isDigital?: boolean;
  price_numeric?: number | string | null;
  price?: number | Record<string, number>;
}

const emptySubscribe = () => () => {};

function EarningsCalculator() {
  const locale = useLocale();
  const isRo = locale === "ro";
  const uiLocale: 'ro' | 'en' = isRo ? 'ro' : 'en';

  const { currency: storeCurrency, exchangeRates, fetchExchangeRates } = useRegionStore();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [averageOrderValueRon, setAverageOrderValueRon] = useState<number>(420);

  useEffect(() => {
    fetchExchangeRates();

    let cancelled = false;
    fetch('/api/products?v=3')
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { products?: CalculatorProduct[] } | null) => {
        if (cancelled || !json?.products?.length) return;
        const activeProducts = json.products.filter((p) => p.is_active !== false);
        const physicalPrices = activeProducts
          .filter((p) => !isDigitalProgramItem(p))
          .map((p) => Number(p.price_numeric) || getProductPrice(p.price, 'RON'))
          .filter((n) => n > 0);
        const digitalPrices = activeProducts
          .filter((p) => isDigitalProgramItem(p))
          .map((p) => Number(p.price_numeric) || getProductPrice(p.price, 'RON'))
          .filter((n) => n > 0);

        const avgPhys =
          physicalPrices.length > 0
            ? physicalPrices.reduce((a, b) => a + b, 0) / physicalPrices.length
            : 430;
        const avgDig =
          digitalPrices.length > 0
            ? digitalPrices.reduce((a, b) => a + b, 0) / digitalPrices.length
            : 147;

        // Weighted AOV reflecting ~80% physical gear (with occasional 2-item/combo uplift) & ~20% digital programs
        const computedAov = Math.round((avgPhys * 1.1 * 0.8 + avgDig * 0.2) / 5) * 5;
        if (computedAov > 0) {
          setAverageOrderValueRon(computedAov);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [fetchExchangeRates]);

  const displayCurrency = normalizeDisplayCurrency(
    mounted ? storeCurrency : (isRo ? 'RON' : 'EUR'),
    isRo ? 'RON' : 'EUR'
  );
  const effectiveRates = useMemo(
    () => ({ ...FALLBACK_RATES, ...(exchangeRates || {}) }),
    [exchangeRates]
  );

  const [salesPerMonth, setSalesPerMonth] = useState<number>(35);
  const [commissionRate, setCommissionRate] = useState<number>(0.10);

  const averageOrderDisplay = useMemo(() => {
    if (displayCurrency === 'RON') return Math.round(averageOrderValueRon);
    return Math.round(convertFromRon(averageOrderValueRon, displayCurrency, effectiveRates));
  }, [averageOrderValueRon, displayCurrency, effectiveRates]);

  const earningsPerOrder = useMemo(() => {
    return Math.round(averageOrderDisplay * commissionRate * 100) / 100;
  }, [averageOrderDisplay, commissionRate]);

  const estimatedEarnings = useMemo(() => {
    return Math.round(salesPerMonth * earningsPerOrder);
  }, [salesPerMonth, earningsPerOrder]);

  const audienceLabel = useMemo(() => {
    if (salesPerMonth <= 20) {
      return isRo ? "Clienți de sală & colegi de antrenament" : "Gym buddies & personal clients";
    } else if (salesPerMonth <= 50) {
      return isRo ? "Antrenor activ / micro-comunitate" : "Active coach / fitness community";
    } else if (salesPerMonth <= 100) {
      return isRo ? "Creator de conținut fitness activ" : "Fitness content creator";
    } else {
      return isRo ? "Atlet de elită & reach extins" : "Elite athlete & broad reach";
    }
  }, [salesPerMonth, isRo]);

  const presetSales = [15, 35, 75, 120];

  const tiers = [
    {
      rate: 0.10,
      label: "10%",
      tierName: "START"
    },
    {
      rate: 0.15,
      label: "15%",
      tierName: "PRO"
    },
    {
      rate: 0.20,
      label: "20%",
      tierName: "ELITE"
    }
  ];

  return (
    <section className="relative w-full order-2 lg:order-2">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="relative bg-zinc-950 border border-white/10 rounded-2xl sm:rounded-[32px] p-4 sm:p-7 md:p-9 overflow-hidden shadow-2xl flex flex-col justify-center backdrop-blur-md"
      >
        {/* Ambient background glow */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#e32f8c]/15 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-60 h-60 bg-purple-900/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="relative z-10">
          
          {/* Header */}
          <div className="flex flex-wrap items-start sm:items-center justify-between gap-2.5 mb-5 pb-4 border-b border-white/10">
            <div>
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#e32f8c] block mb-1">
                {isRo ? "SIMULATOR PARTENERI" : "PARTNER SIMULATOR"}
              </span>
              <h3 className="text-lg sm:text-2xl font-black uppercase text-white tracking-tight font-heading">
                {isRo ? "POTENȚIAL DE CÂȘTIG TRENZONE®" : "TRENZONE® REVENUE SIMULATOR"}
              </h3>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] font-bold text-zinc-300 shrink-0">
              <TrendingUp className="w-3.5 h-3.5 text-[#e32f8c]" />
              <span>
                {isRo ? "Valoare medie:" : "Avg order:"}{" "}
                {formatMoneyInCurrency(averageOrderDisplay, displayCurrency, uiLocale, 0)}
              </span>
            </div>
          </div>

          {/* Tier Selector with Clean Centered Cards (Zero Truncation on Phone) */}
          <div className="mb-5">
            <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-2">
              {isRo ? "Nivel Comision Partener" : "Partner Commission Tier"}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {tiers.map((t) => {
                const isSelected = commissionRate === t.rate;
                return (
                  <button
                    key={t.rate}
                    type="button"
                    onClick={() => setCommissionRate(t.rate)}
                    className={`min-h-14 py-3 px-2 rounded-xl border text-center transition-all duration-200 cursor-pointer active:scale-[0.98] ${
                      isSelected 
                        ? "bg-[#e32f8c]/20 border-[#e32f8c] shadow-[0_0_15px_rgba(227,47,140,0.3)]" 
                        : "bg-zinc-900/80 border-white/5 hover:border-white/15"
                    }`}
                  >
                    <div className={`text-base sm:text-lg font-black leading-none mb-1 ${isSelected ? "text-[#e32f8c]" : "text-white"}`}>
                      {t.label}
                    </div>
                    <div className={`text-[9px] sm:text-[10px] font-black uppercase tracking-wider ${
                      isSelected ? "text-white" : "text-zinc-500"
                    }`}>
                      {t.tierName}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sales Volume Control */}
          <div className="mb-5 p-3.5 sm:p-5 rounded-2xl bg-zinc-900/60 border border-white/5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                {isRo ? "Comenzi Generate Lunar" : "Estimated Monthly Orders"}
              </label>
              <div className="flex items-baseline gap-1 shrink-0">
                <span className="text-2xl font-black text-white">{salesPerMonth}</span>
                <span className="text-xs text-zinc-500 font-bold">{isRo ? "colete" : "orders"}</span>
              </div>
            </div>

            {/* Audience Context Tag */}
            <div className="text-[11px] text-[#e32f8c] font-medium mb-3">
              {audienceLabel}
            </div>

            {/* Preset Volume Quick Buttons */}
            <div className="grid grid-cols-4 gap-2 mb-4">
              {presetSales.map((qty) => (
                <button
                  key={qty}
                  type="button"
                  onClick={() => setSalesPerMonth(qty)}
                  className={`min-h-11 py-2.5 px-2 rounded-xl text-xs font-black transition-all cursor-pointer active:scale-[0.98] ${
                    salesPerMonth === qty
                      ? "bg-white text-black shadow-sm"
                      : "bg-white/5 hover:bg-white/10 text-zinc-400"
                  }`}
                >
                  {qty}
                </button>
              ))}
            </div>

            {/* Slider */}
            <div className="relative flex items-center w-full h-10">
              <div className="absolute left-0 right-0 h-2 rounded-full bg-zinc-800 overflow-hidden pointer-events-none">
                <div 
                  className="absolute top-0 left-0 h-full bg-[#e32f8c]"
                  style={{ width: `${Math.min(100, (salesPerMonth / 150) * 100)}%` }}
                />
              </div>
              <input 
                type="range" 
                min="5" 
                max="150" 
                step="5"
                aria-label={isRo ? "Comenzi generate lunar" : "Estimated monthly orders"}
                value={salesPerMonth} 
                onChange={(e) => setSalesPerMonth(parseInt(e.target.value, 10))}
                className="w-full h-full appearance-none cursor-pointer outline-none bg-transparent relative z-10 
                           [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-7 [&::-webkit-slider-thumb]:h-7 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#e32f8c] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-[0_0_12px_rgba(227,47,140,0.5)] 
                           [&::-moz-range-thumb]:w-7 [&::-moz-range-thumb]:h-7 [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-[#e32f8c] [&::-moz-range-thumb]:rounded-full"
              />
            </div>
            <div className="flex justify-between mt-1 text-[10px] font-bold text-zinc-500">
              <span>{isRo ? '5 comenzi' : '5 orders'}</span>
              <span>75</span>
              <span>{isRo ? '150+ comenzi' : '150+ orders'}</span>
            </div>
          </div>

          {/* Results Display */}
          <div className="rounded-2xl bg-gradient-to-br from-[#e32f8c]/15 via-zinc-900/90 to-black border border-[#e32f8c]/30 p-4 sm:p-6 text-center relative overflow-hidden shadow-inner">
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1.5 block">
              {isRo ? "Câștig Lunar Estimat" : "Estimated Monthly Payout"}
            </span>
            <div className="flex items-baseline justify-center gap-2 mb-2.5">
              <span className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight">
                {formatMoneyInCurrency(estimatedEarnings, displayCurrency, uiLocale, 0)}
              </span>
            </div>

            {/* Micro breakdown pill */}
            <div className="flex justify-center">
              <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-bold text-zinc-300">
                {isRo
                  ? `~${formatMoneyInCurrency(earningsPerOrder, displayCurrency, uiLocale, Number.isInteger(earningsPerOrder) ? 0 : 2)} profit / comandă`
                  : `~${formatMoneyInCurrency(earningsPerOrder, displayCurrency, uiLocale, Number.isInteger(earningsPerOrder) ? 0 : 2)} commission / order`}
              </span>
            </div>
          </div>

        </div>
      </motion.div>

      {/* Footnote */}
      <p className="text-xs text-zinc-500 font-medium leading-relaxed text-center mt-4 max-w-xl mx-auto">
        {isRo 
          ? "Toți partenerii pornesc la comisionul de bază de 10%, cu posibilitatea de a avansa rapid la 15% și 20% în funcție de numărul de comenzi generate."
          : "All partners start at 10% base commission, scaling up to 15% and 20% based on monthly order performance."}
      </p>
    </section>
  );
}

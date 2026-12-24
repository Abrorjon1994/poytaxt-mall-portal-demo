"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Clock, Flame } from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { HeroSearch } from "@/components/HeroSearch";
import { useLanguage } from "@/components/LanguageProvider";
import { PromoCard } from "@/components/PromoCard";
import { Reveal } from "@/components/Reveal";
import { StoreCard } from "@/components/StoreCard";
import {
  getCategories,
  getPromotions,
  getStores,
  type Category,
  type Promotion,
  type Store,
} from "@/lib/api";
import { pickText } from "@/lib/i18n";

export default function HomePage() {
  const { lang, t } = useLanguage();
  const ru = lang === "ru";
  const [categories, setCategories] = useState<Category[]>([]);
  const [promos, setPromos] = useState<Promotion[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(false);
    try {
      const [catData, promoData, storeData] = await Promise.all([
        getCategories(),
        getPromotions(),
        getStores(),
      ]);
      setCategories(catData);
      setPromos(promoData.slice(0, 3));
      setStores(storeData.slice(0, 6));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  return (
    <div className="space-y-12 sm:space-y-14">
      {/* Hero Section (overflow-visible so Live Search dropdown never clips) */}
      <section className="relative z-20 rounded-3xl border border-[var(--border)] bg-[#1A212F] p-6 shadow-md sm:p-10 md:p-14">
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
          <img
            src="/images/hero-mall.full.webp"
            alt="Poytaxt Savdo Majmuasi"
            className="animate-ken-burns h-full w-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#131823]/88 via-[#1A212F]/70 to-[#1A212F]/35"
          />
        </div>

        <div className="relative z-10">
          <div
            style={{ animationDelay: "40ms" }}
            className="animate-hero-rise flex flex-wrap items-center justify-between gap-3 text-xs font-medium uppercase tracking-[0.14em] text-white/80"
          >
            <span>{t.heroEyebrow}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-white backdrop-blur-md">
              <Clock className="h-3.5 w-3.5 text-[#E5B8A8]" strokeWidth={1.8} />
              {t.hoursLabel}: {t.hoursRange}
            </span>
          </div>

          <h1
            style={{ animationDelay: "120ms" }}
            className="animate-hero-rise mt-5 font-display text-4xl font-medium leading-[1.05] text-white sm:text-5xl md:text-6xl"
          >
            {t.heroTitle}
          </h1>
          <p
            style={{ animationDelay: "200ms" }}
            className="animate-hero-rise mt-3 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base"
          >
            {t.heroDesc}
          </p>

          <div style={{ animationDelay: "280ms" }} className="animate-hero-rise">
            <HeroSearch />
          </div>
        </div>
      </section>

      {error && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-[var(--copper-soft)] bg-[var(--copper-tint)] p-4 sm:flex-row sm:items-center">
          <p className="text-sm text-[var(--ink)]">{t.loadError}</p>
          <button
            type="button"
            onClick={() => void loadData()}
            className="cursor-pointer rounded-full bg-[var(--copper)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--copper-hover)]"
          >
            {t.retry}
          </button>
        </div>
      )}

      {/* Categories */}
      <Reveal>
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-3xl font-medium text-[var(--ink)]">
            {t.categoriesTitle}
          </h2>
          <Link
            href="/stores"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-[var(--copper)] hover:underline"
          >
            {t.seeAll}
            <ArrowRight className="h-4 w-4" strokeWidth={1.7} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
                />
              ))
            : categories.map((cat, idx) => (
                <Reveal key={cat.id} delayMs={idx * 55}>
                <Link
                  href={`/stores?category=${encodeURIComponent(cat.slug)}`}
                  className="group flex h-full min-w-0 flex-col items-start justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[var(--copper-soft)] hover:shadow-md active:scale-[0.98]"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--copper-soft)] text-[var(--copper)] transition-colors group-hover:bg-[var(--copper-tint)]">
                    <CategoryIcon name={cat.icon} className="h-5 w-5" />
                  </span>
                  <div className="mt-4 min-w-0 w-full">
                    <div className="truncate text-sm font-semibold text-[var(--ink)]">
                      {pickText(lang, cat.name_uz, cat.name_ru)}
                    </div>
                    <div className="text-xs text-[var(--ink-muted)]">
                      {t.storesCount(cat.store_count)}
                    </div>
                  </div>
                </Link>
                </Reveal>
              ))}
        </div>
      </section>
      </Reveal>

      {/* Active Promotions — highlighted champagne band for editorial contrast */}
      <Reveal>
      <section className="relative overflow-hidden rounded-3xl border border-[#E2D6C5] bg-[#F2EBE0] p-6 shadow-sm sm:p-8 md:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#D8A56A]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#B43E2B]/10 blur-3xl"
        />

        <div className="relative z-10 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B43E2B]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#9A3423]">
                <Flame className="h-3.5 w-3.5 text-[#B43E2B]" strokeWidth={2} />
                {ru ? "Горячие предложения" : "Dolzarb chegirmalar"}
              </span>
              <h2 className="mt-2 font-display text-3xl font-medium text-[var(--ink)] sm:text-4xl">
                {t.promosTitle}
              </h2>
              <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
                {t.promosSubtitle}
              </p>
            </div>
            <Link
              href="/promos"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#D4C5B1] bg-white px-4 py-2 text-xs font-semibold text-[var(--ink)] shadow-sm transition-all hover:border-[#B43E2B]/40 hover:text-[#9A3423] active:scale-[0.98]"
            >
              {t.seeAll}
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {loading
              ? Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-72 animate-pulse rounded-2xl border border-[#E2D6C5] bg-white/80"
                  />
                ))
              : promos.map((promo, idx) => (
                  <Reveal key={promo.id} delayMs={idx * 90}>
                    <PromoCard promo={promo} />
                  </Reveal>
                ))}
          </div>
        </div>
      </section>
      </Reveal>

      {/* Featured Stores */}
      <Reveal>
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-3xl font-medium text-[var(--ink)]">
            {t.featuredStoresTitle}
          </h2>
          <Link
            href="/stores"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-[var(--copper)] hover:underline"
          >
            {t.seeAll}
            <ArrowRight className="h-4 w-4" strokeWidth={1.7} />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-56 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
                />
              ))
            : stores.map((store, idx) => (
                <Reveal key={store.id} delayMs={idx * 65}>
                  <StoreCard store={store} />
                </Reveal>
              ))}
        </div>
      </section>
      </Reveal>
    </div>
  );
}

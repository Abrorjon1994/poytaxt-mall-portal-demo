"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Clock, Flame } from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { HeroSearch } from "@/components/HeroSearch";
import { HorizontalCarousel } from "@/components/HorizontalCarousel";
import { useLanguage } from "@/components/LanguageProvider";
import { PromoCard } from "@/components/PromoCard";
import { Reveal } from "@/components/Reveal";
import { StoreCard } from "@/components/StoreCard";
import {
  getCategories,
  getPopularStores,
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
        getPopularStores(2, 14).catch(() => getStores()),
      ]);
      setCategories(catData);
      setPromos(promoData);
      setStores(storeData);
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
      <section className="relative z-20 rounded-3xl border border-[var(--border)] bg-[#141A26] p-6 shadow-md sm:p-10 md:px-14 md:py-12">
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
          <img
            src="/images/hero-mall.full.webp"
            alt="Poytaxt Savdo Majmuasi"
            className="animate-ken-burns h-full w-full object-cover object-center"
          />
          {/* Dual-layer architectural scrim for WCAG AAA legibility across the full width */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#0E131D]/92 via-[#131823]/76 to-[#131823]/48"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#0E131D]/55 via-transparent to-[#0E131D]/60"
          />
        </div>

        <div className="relative z-10">
          <div
            style={{ animationDelay: "40ms" }}
            className="animate-hero-rise flex flex-wrap items-center justify-between gap-3"
          >
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-white/80">
              {t.heroEyebrow}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#0E131D]/80 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-white shadow-sm backdrop-blur-md">
              <Clock className="h-3.5 w-3.5 shrink-0 text-[#E8B89A]" strokeWidth={2} />
              <span className="text-white/75">{t.hoursLabel}</span>
              <span className="tabular-nums text-white">{t.hoursRange}</span>
            </span>
          </div>

          <h1
            style={{ animationDelay: "120ms" }}
            className="animate-hero-rise mt-4 font-display text-3xl font-semibold leading-[1.08] tracking-[-0.02em] text-white drop-shadow-sm sm:text-5xl md:text-[54px]"
          >
            {t.heroTitle}
          </h1>
          <p
            style={{ animationDelay: "190ms" }}
            className="animate-hero-rise mt-2.5 text-sm font-medium tracking-wide text-white/90 sm:text-base"
          >
            {t.heroDesc}
          </p>

          <div style={{ animationDelay: "260ms" }} className="animate-hero-rise">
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

      {/* Categories — compact horizontal pill strip (icon + name) */}
      <Reveal>
      <section>
        <HorizontalCarousel
          ariaLabel={t.categoriesTitle}
          hideHeaderRightWhenFits
          trackClassName="gap-2.5"
          headerLeft={
            <h2 className="font-display text-2xl font-medium text-[var(--ink)] sm:text-3xl">
              {t.categoriesTitle}
            </h2>
          }
          headerRight={
            <Link
              href="/stores"
              className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-[var(--copper)] hover:underline"
            >
              {t.seeAll}
              <ArrowRight className="h-4 w-4" strokeWidth={1.7} />
            </Link>
          }
        >
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-10 w-32 shrink-0 snap-start animate-pulse rounded-full border border-[var(--border)] bg-[var(--surface)]"
                />
              ))
            : categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/stores?category=${encodeURIComponent(cat.slug)}`}
                  className="group inline-flex shrink-0 snap-start items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-medium text-[var(--ink)] shadow-sm transition-all hover:-translate-y-0.5 hover:border-[var(--copper-soft)] hover:bg-[var(--copper-tint)]/50 hover:text-[var(--copper)] active:scale-[0.98]"
                >
                  <CategoryIcon
                    name={cat.icon}
                    className="h-4 w-4 shrink-0 text-[var(--copper)]"
                  />
                  <span className="whitespace-nowrap">
                    {pickText(lang, cat.name_uz, cat.name_ru)}
                  </span>
                </Link>
              ))}
        </HorizontalCarousel>
      </section>
      </Reveal>

      {/* Active Promotions — highlighted champagne band with horizontal carousel */}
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

        <div className="relative z-10">
          <HorizontalCarousel
            ariaLabel={t.promosTitle}
            tone="warm"
            trackClassName="gap-5"
            headerLeft={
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
            }
            headerRight={
              <Link
                href="/promos"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#D4C5B1] bg-white px-4 py-2 text-xs font-semibold text-[var(--ink)] shadow-sm transition-all hover:border-[#B43E2B]/40 hover:text-[#9A3423] active:scale-[0.98]"
              >
                {t.seeAll}
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
              </Link>
            }
          >
            {loading
              ? Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-72 w-[85%] shrink-0 snap-start animate-pulse rounded-2xl border border-[#E2D6C5] bg-white/80 sm:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-0.833rem)]"
                  />
                ))
              : promos.map((promo) => (
                  <div
                    key={promo.id}
                    className="w-[85%] shrink-0 snap-start sm:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-0.833rem)]"
                  >
                    <PromoCard promo={promo} />
                  </div>
                ))}
          </HorizontalCarousel>
        </div>
      </section>
      </Reveal>

      {/* Mall Stores — horizontal carousel showing all active stores fairly */}
      <Reveal>
      <section>
        <HorizontalCarousel
          ariaLabel={t.featuredStoresTitle}
          trackClassName="gap-4"
          headerLeft={
            <div>
              <h2 className="font-display text-3xl font-medium text-[var(--ink)]">
                {t.featuredStoresTitle}
              </h2>
              <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
                {t.featuredStoresSubtitle}
              </p>
            </div>
          }
          headerRight={
            <Link
              href="/stores"
              className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-[var(--copper)] hover:underline"
            >
              {t.seeAll}
              <ArrowRight className="h-4 w-4" strokeWidth={1.7} />
            </Link>
          }
        >
          {loading
            ? Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="h-56 w-[82%] shrink-0 snap-start animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)] sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.667rem)]"
                />
              ))
            : stores.map((store) => (
                <div
                  key={store.id}
                  className="w-[82%] shrink-0 snap-start sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.667rem)]"
                >
                  <StoreCard store={store} />
                </div>
              ))}
        </HorizontalCarousel>
      </section>
      </Reveal>
    </div>
  );
}

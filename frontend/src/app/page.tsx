"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Clock, Search } from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useLanguage } from "@/components/LanguageProvider";
import { PromoCard } from "@/components/PromoCard";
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
  const router = useRouter();
  const { lang, t } = useLanguage();
  const [query, setQuery] = useState("");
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

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/stores?q=${encodeURIComponent(trimmed)}` : "/stores");
  };

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Hero Section (ready for looping background <video poster={HERO_IMAGE}> later) */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[#1A212F] p-6 sm:p-10 md:p-14">
        <img
          src="/images/hero-mall.full.webp"
          alt="Poytaxt Savdo Majmuasi"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#131823]/88 via-[#1A212F]/70 to-[#1A212F]/35"
        />

        <div className="relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-medium uppercase tracking-[0.14em] text-white/80">
            <span>{t.heroEyebrow}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-white backdrop-blur-md">
              <Clock className="h-3.5 w-3.5 text-[#E5B8A8]" strokeWidth={1.8} />
              {t.hoursLabel}: {t.hoursRange}
            </span>
          </div>

          <h1 className="mt-5 font-display text-4xl font-medium leading-[1.05] text-white sm:text-5xl md:text-6xl">
            {t.heroTitle}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
            {t.heroDesc}
          </p>

          {/* Immediately visible search bar */}
          <form
            onSubmit={handleSearch}
            className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center"
          >
            <label className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl border border-white/25 bg-white/95 px-4 py-3 shadow-lg backdrop-blur-sm focus-within:border-[var(--copper)] focus-within:bg-white">
              <Search
                className="h-5 w-5 shrink-0 text-[var(--ink-muted)]"
                strokeWidth={1.7}
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchPlaceholder}
                className="min-w-0 flex-1 bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none sm:text-base"
              />
            </label>
            <button
              type="submit"
              className="cursor-pointer rounded-2xl bg-[var(--copper)] px-6 py-3.5 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-[var(--copper-hover)] sm:shrink-0"
            >
              {t.searchButton}
            </button>
          </form>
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
            : categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/stores?category=${encodeURIComponent(cat.slug)}`}
                  className="group flex min-w-0 flex-col items-start justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--copper-soft)]"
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
              ))}
        </div>
      </section>

      {/* Active Promotions */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-medium text-[var(--ink)]">
              {t.promosTitle}
            </h2>
            <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
              {t.promosSubtitle}
            </p>
          </div>
          <Link
            href="/promos"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-[var(--copper)] hover:underline"
          >
            {t.seeAll}
            <ArrowRight className="h-4 w-4" strokeWidth={1.7} />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {loading
            ? Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="h-48 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
                />
              ))
            : promos.map((promo) => <PromoCard key={promo.id} promo={promo} />)}
        </div>
      </section>

      {/* Featured Stores */}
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
            : stores.map((store) => <StoreCard key={store.id} store={store} />)}
        </div>
      </section>
    </div>
  );
}

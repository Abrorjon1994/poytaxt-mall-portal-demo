"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Tag, X } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { StoreCard } from "@/components/StoreCard";
import { getCategories, getStores, type Category, type Store } from "@/lib/api";
import { pickText } from "@/lib/i18n";

function StoresCatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang, t } = useLanguage();

  const initialQ = searchParams.get("q") || "";
  const initialCat = searchParams.get("category") || "";
  const initialFloor = searchParams.get("floor") || "";
  const initialPromo = searchParams.get("has_promo") === "true";

  const [query, setQuery] = useState(initialQ);
  const [selectedCategory, setSelectedCategory] = useState(initialCat);
  const [selectedFloor, setSelectedFloor] = useState(initialFloor);
  const [onlyPromos, setOnlyPromos] = useState(initialPromo);
  const [categories, setCategories] = useState<Category[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(() => {
        // non-fatal for filter chips
      });
  }, []);

  const syncUrl = useCallback(
    (q: string, cat: string, floor: string, promo: boolean) => {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (cat) params.set("category", cat);
      if (floor) params.set("floor", floor);
      if (promo) params.set("has_promo", "true");
      const qs = params.toString();
      router.replace(`/stores${qs ? `?${qs}` : ""}`, { scroll: false });
    },
    [router]
  );

  const fetchList = useCallback(async (q: string, cat: string, floor: string, promo: boolean) => {
    setLoading(true);
    setError(false);
    try {
      const data = await getStores({ q, category: cat, floor, hasPromo: promo });
      setStores(data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchList(query, selectedCategory, selectedFloor, onlyPromos);
      syncUrl(query, selectedCategory, selectedFloor, onlyPromos);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [query, selectedCategory, selectedFloor, onlyPromos, fetchList, syncUrl]);

  const clearAll = () => {
    setQuery("");
    setSelectedCategory("");
    setSelectedFloor("");
    setOnlyPromos(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl font-medium text-[var(--ink)] sm:text-5xl">
            {t.navStores}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            {t.storesCount(stores.length)}
          </p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 focus-within:border-[var(--copper)] focus-within:bg-[var(--surface)]">
            <Search
              className="h-4.5 w-4.5 shrink-0 text-[var(--ink-muted)]"
              strokeWidth={1.7}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="min-w-0 flex-1 bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="cursor-pointer rounded-full p-0.5 text-[var(--ink-muted)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </label>

          <button
            type="button"
            onClick={() => setOnlyPromos((v) => !v)}
            aria-pressed={onlyPromos}
            className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
              onlyPromos
                ? "border-[var(--copper)] bg-[var(--copper)] text-white"
                : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--copper-soft)]"
            }`}
          >
            <Tag className="h-4 w-4 shrink-0" strokeWidth={1.7} />
            <span>{t.onlyPromos}</span>
          </button>
        </div>

        {/* Floor Filter Chips */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedFloor("")}
            className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors ${
              selectedFloor === ""
                ? "border-[var(--copper)] bg-[var(--copper-tint)] text-[var(--copper)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            {t.allFloors}
          </button>
          {["1", "2", "3"].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setSelectedFloor(f)}
              className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors ${
                selectedFloor === f
                  ? "border-[var(--copper)] bg-[var(--copper-tint)] text-[var(--copper)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              {f}-{t.floorSuffix}
            </button>
          ))}
        </div>

        {/* Scrollable category chips — never clipped */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory("")}
            className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              selectedCategory === ""
                ? "bg-[var(--ink)] text-white"
                : "bg-[var(--bg)] text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
            }`}
          >
            {t.allCategories}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                selectedCategory === cat.slug
                  ? "bg-[var(--ink)] text-white"
                  : "bg-[var(--bg)] text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
              }`}
            >
              {pickText(lang, cat.name_uz, cat.name_ru)}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-[var(--copper-soft)] bg-[var(--copper-tint)] p-4 sm:flex-row sm:items-center">
          <p className="text-sm text-[var(--ink)]">{t.loadError}</p>
          <button
            type="button"
            onClick={() => void fetchList(query, selectedCategory, selectedFloor, onlyPromos)}
            className="cursor-pointer rounded-full bg-[var(--copper)] px-4 py-1.5 text-xs font-semibold text-white"
          >
            {t.retry}
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-56 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
            />
          ))}
        </div>
      ) : error ? null : stores.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
          <h2 className="font-display text-2xl font-medium text-[var(--ink)]">
            {t.noStoresTitle}
          </h2>
          <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
            {t.noStoresDesc}
          </p>
          <button
            type="button"
            onClick={clearAll}
            className="mt-5 cursor-pointer rounded-full bg-[var(--copper)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--copper-hover)]"
          >
            {t.clearFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stores.map((store) => (
            <StoreCard key={store.id} store={store} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function StoresPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-[var(--surface)]" />}>
      <StoresCatalogContent />
    </Suspense>
  );
}

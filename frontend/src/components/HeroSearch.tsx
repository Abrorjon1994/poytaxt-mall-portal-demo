"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Search, Sparkles, Store as StoreIcon, Tag, X } from "lucide-react";
import {
  getProducts,
  getPromotions,
  getStores,
  type ProductCatalogItem,
  type Promotion,
  type Store,
} from "@/lib/api";
import { pickText } from "@/lib/i18n";
import { getProductFallbackImage, toTieredImage } from "@/lib/media";
import { useLanguage } from "./LanguageProvider";

function formatPriceUzs(amount: number, lang: "uz" | "ru"): string {
  const formatted = new Intl.NumberFormat("ru-RU").format(amount);
  return lang === "ru" ? `${formatted} сум` : `${formatted} so'm`;
}

type DropdownItem =
  | { kind: "store"; id: string; href: string; store: Store }
  | { kind: "product"; id: string; href: string; product: ProductCatalogItem }
  | { kind: "promo"; id: string; href: string; promo: Promotion };

const QUICK_SUGGESTIONS_UZ = ["Krossovka", "Atir", "Kofe", "Palto", "Kostyum"];
const QUICK_SUGGESTIONS_RU = ["Кроссовки", "Парфюм", "Кофе", "Пальто", "Костюм"];

function HighlightText({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded bg-[var(--copper-tint)] px-0.5 font-semibold text-[var(--copper-hover)]">
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  );
}

export function HeroSearch() {
  const router = useRouter();
  const { lang, t } = useLanguage();
  const ru = lang === "ru";

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [storeHits, setStoreHits] = useState<Store[]>([]);
  const [productHits, setProductHits] = useState<ProductCatalogItem[]>([]);
  const [promoHits, setPromoHits] = useState<Promotion[]>([]);
  const [allPromos, setAllPromos] = useState<Promotion[] | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const reqIdRef = useRef(0);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setStoreHits([]);
      setProductHits([]);
      setPromoHits([]);
      setLoading(false);
      setActiveIndex(-1);
      return;
    }

    const currentReq = ++reqIdRef.current;
    setLoading(true);
    setOpen(true);

    const timer = window.setTimeout(async () => {
      try {
        const [storesData, productsData, promosSource] = await Promise.all([
          getStores({ q: trimmed }),
          getProducts({ q: trimmed }),
          allPromos ? Promise.resolve(allPromos) : getPromotions().catch(() => [] as Promotion[]),
        ]);
        if (currentReq !== reqIdRef.current) return;

        if (!allPromos) setAllPromos(promosSource);
        const lower = trimmed.toLowerCase();
        const matchedPromos = promosSource
          .filter(
            (p) =>
              p.title_uz.toLowerCase().includes(lower) ||
              p.title_ru.toLowerCase().includes(lower) ||
              p.store.name.toLowerCase().includes(lower)
          )
          .slice(0, 2);

        setStoreHits(storesData.slice(0, 4));
        setProductHits(productsData.slice(0, 4));
        setPromoHits(matchedPromos);
        setActiveIndex(-1);
      } catch {
        if (currentReq === reqIdRef.current) {
          setStoreHits([]);
          setProductHits([]);
          setPromoHits([]);
        }
      } finally {
        if (currentReq === reqIdRef.current) {
          setLoading(false);
        }
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [query, allPromos]);

  const flatItems = useMemo<DropdownItem[]>(() => {
    const out: DropdownItem[] = [];
    for (const s of storeHits) {
      out.push({ kind: "store", id: `s-${s.id}`, href: `/stores/${s.slug}`, store: s });
    }
    for (const p of productHits) {
      out.push({ kind: "product", id: `p-${p.id}`, href: `/products/${p.id}`, product: p });
    }
    for (const pr of promoHits) {
      out.push({ kind: "promo", id: `pr-${pr.id}`, href: `/stores/${pr.store.slug}`, promo: pr });
    }
    return out;
  }, [storeHits, productHits, promoHits]);

  const hasQuery = query.trim().length >= 2;
  const hasResults = flatItems.length > 0;
  const suggestions = ru ? QUICK_SUGGESTIONS_RU : QUICK_SUGGESTIONS_UZ;

  const submitSearch = (targetQuery = query) => {
    const trimmed = targetQuery.trim();
    setOpen(false);
    setActiveIndex(-1);
    router.push(trimmed ? `/stores?q=${encodeURIComponent(trimmed)}` : "/stores");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && flatItems[activeIndex]) {
      const target = flatItems[activeIndex];
      setOpen(false);
      router.push(target.href);
      return;
    }
    submitSearch();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && e.key === "ArrowDown" && hasQuery) {
      setOpen(true);
      return;
    }
    if (e.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (!flatItems.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatItems.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? flatItems.length - 1 : prev - 1));
    }
  };

  let cursor = 0;

  return (
    <div ref={containerRef} className="relative mt-6">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
      >
        <div className="relative flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl border border-white/30 bg-white/95 px-4 py-3 shadow-lg backdrop-blur-sm transition-all focus-within:border-[var(--copper)] focus-within:bg-white focus-within:ring-2 focus-within:ring-[var(--copper)]/25">
          <Search
            className="h-5 w-5 shrink-0 text-[var(--ink-muted)]"
            strokeWidth={1.8}
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => {
              if (query.trim().length >= 2) setOpen(true);
            }}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
            aria-expanded={open && hasQuery}
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none sm:text-base"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setOpen(false);
                inputRef.current?.focus();
              }}
              aria-label={ru ? "Очистить" : "Tozalash"}
              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg)] hover:text-[var(--ink)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <button
          type="submit"
          className="cursor-pointer rounded-2xl bg-[var(--copper)] px-6 py-3.5 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-[var(--copper-hover)] sm:shrink-0"
        >
          {t.searchButton}
        </button>
      </form>

      {open && hasQuery && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto rounded-2xl border border-[#DFD4C5] bg-white p-2 shadow-2xl"
        >
          {loading ? (
            <div className="space-y-2 p-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="h-12 animate-pulse rounded-xl bg-[#F4EEE6]"
                />
              ))}
            </div>
          ) : !hasResults ? (
            <div className="p-4 text-center sm:text-left">
              <p className="text-sm font-medium text-[var(--ink)]">
                {ru
                  ? `По запросу «${query.trim()}» ничего не найдено`
                  : `«${query.trim()}» bo'yicha natija topilmadi`}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                {ru
                  ? "Попробуйте один из популярных запросов:"
                  : "Quyidagi ommabop so'rovlardan birini sinab ko'ring:"}
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                {suggestions.map((word) => (
                  <button
                    key={word}
                    type="button"
                    onClick={() => {
                      setQuery(word);
                      inputRef.current?.focus();
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--copper)] hover:bg-[var(--copper-tint)] hover:text-[var(--copper-hover)]"
                  >
                    <Sparkles className="h-3 w-3 text-[var(--copper)]" />
                    {word}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {storeHits.length > 0 && (
                <div>
                  <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                    {ru ? "Магазины" : "Do'konlar"}
                  </p>
                  {storeHits.map((store) => {
                    const idx = cursor++;
                    const active = idx === activeIndex;
                    return (
                      <Link
                        key={`store-${store.id}`}
                        href={`/stores/${store.slug}`}
                        onClick={() => setOpen(false)}
                        onMouseEnter={() => setActiveIndex(idx)}
                        className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors ${
                          active ? "bg-[var(--copper-tint)]" : "hover:bg-[#FAF6F0]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--copper)]">
                            <StoreIcon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[var(--ink)]">
                              <HighlightText text={store.name} query={query} />
                            </p>
                            <p className="truncate text-xs text-[var(--ink-muted)]">
                              {pickText(lang, store.category.name_uz, store.category.name_ru)}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-[var(--bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                          {store.floor.number}-{t.floorSuffix}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}

              {productHits.length > 0 && (
                <div>
                  <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                    {ru ? "Товары" : "Mahsulotlar"}
                  </p>
                  {productHits.map((product) => {
                    const idx = cursor++;
                    const active = idx === activeIndex;
                    const name = pickText(lang, product.name_uz, product.name_ru);
                    const rawImg = product.images?.[0] || "";
                    const thumb = rawImg
                      ? toTieredImage(rawImg, "thumb")
                      : getProductFallbackImage(product.name_uz, product.store.category_slug, "thumb");
                    return (
                      <Link
                        key={`prod-${product.id}`}
                        href={`/products/${product.id}`}
                        onClick={() => setOpen(false)}
                        onMouseEnter={() => setActiveIndex(idx)}
                        className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2 transition-colors ${
                          active ? "bg-[var(--copper-tint)]" : "hover:bg-[#FAF6F0]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <img
                            src={thumb}
                            alt={name}
                            className="h-10 w-10 shrink-0 rounded-lg border border-[var(--border)] object-cover"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[var(--ink)]">
                              <HighlightText text={name} query={query} />
                            </p>
                            <p className="truncate text-xs text-[var(--ink-muted)]">
                              {product.store.name} · {product.store.floor_number}-{t.floorSuffix}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-xs font-semibold tabular-nums text-[var(--copper-hover)]">
                          {formatPriceUzs(product.price_uzs, lang)}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}

              {promoHits.length > 0 && (
                <div>
                  <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                    {ru ? "Акции" : "Aksiyalar"}
                  </p>
                  {promoHits.map((promo) => {
                    const idx = cursor++;
                    const active = idx === activeIndex;
                    const title = pickText(lang, promo.title_uz, promo.title_ru);
                    return (
                      <Link
                        key={`promo-${promo.id}`}
                        href={`/stores/${promo.store.slug}`}
                        onClick={() => setOpen(false)}
                        onMouseEnter={() => setActiveIndex(idx)}
                        className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2 transition-colors ${
                          active ? "bg-[var(--copper-tint)]" : "hover:bg-[#FAF6F0]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#B43E2B]/10 text-[#B43E2B]">
                            <Tag className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[var(--ink)]">
                              <HighlightText text={title} query={query} />
                            </p>
                            <p className="truncate text-xs text-[var(--ink-muted)]">
                              {promo.store.name}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-[#B43E2B] px-2.5 py-0.5 text-[11px] font-bold text-white">
                          {promo.discount_label || t.promoBadge}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={() => submitSearch()}
                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border-t border-[var(--border)] bg-[#FAF6F0] px-3 py-2.5 text-xs font-semibold text-[var(--copper-hover)] transition-colors hover:bg-[var(--copper-tint)]"
              >
                {ru
                  ? `Посмотреть все результаты для «${query.trim()}»`
                  : `«${query.trim()}» bo'yicha barcha natijalarni ko'rish`}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

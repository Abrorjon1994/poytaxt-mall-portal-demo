"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart, MapPin, Minus, Plus, Search, ShoppingBag, X } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import {
  API_BASE_URL,
  getCategories,
  getProducts,
  type Category,
  type ProductCatalogItem,
} from "@/lib/api";
import { useCart } from "@/lib/cart";
import { useFavorites } from "@/lib/favorites";
import { pickText } from "@/lib/i18n";
import { getProductFallbackImage, toTieredImage } from "@/lib/media";

export default function ProductsPage() {
  const { lang, t } = useLanguage();
  const ru = lang === "ru";
  const { favoriteIds, isFavorite, toggleFavorite } = useFavorites();
  const { addItem, updateQty, getItemQty, totalCount } = useCart();
  const [selectedVariants, setSelectedVariants] = useState<Record<number, number>>({});

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<ProductCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [floor, setFloor] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sort, setSort] = useState<"name" | "price_asc" | "price_desc">("name");

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {});
  }, []);

  const loadProducts = () => {
    setLoading(true);
    setError(false);
    getProducts({ q: query, category, floor, inStock: inStockOnly, sort })
      .then(setProducts)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const timer = window.setTimeout(loadProducts, 200);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, category, floor, inStockOnly, sort]);

  const visibleProducts = favoritesOnly
    ? products.filter((p) => favoriteIds.includes(p.id))
    : products;

  const hasActiveFilter = Boolean(query || category || floor || inStockOnly || favoritesOnly);

  const clearFilters = () => {
    setQuery("");
    setCategory("");
    setFloor("");
    setInStockOnly(false);
    setFavoritesOnly(false);
    setSort("name");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-medium text-[var(--ink)] sm:text-5xl">
            {ru ? `Товары (${visibleProducts.length})` : `Mahsulotlar (${visibleProducts.length})`}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            {ru
              ? "Поиск по всем бутикам и этажам · сохраняйте понравившиеся в Избранное"
              : "Barcha do'kon va qavatlar bo'yicha qidiruv · yoqqanlarini Sevimlilarga saqlang"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFavoritesOnly((prev) => !prev)}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
              favoritesOnly
                ? "border-[var(--copper)] bg-[var(--copper)] text-white"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--copper-soft)]"
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${favoritesOnly ? "fill-white" : "text-[var(--copper)]"}`} />
            <span>
              {ru ? "Избранное" : "Sevimlilar"} ({favoriteIds.length})
            </span>
          </button>

          <Link
            href="/cart"
            className="inline-flex items-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>
              {ru ? "Корзина" : "Savat"} ({totalCount})
            </span>
          </Link>
        </div>
      </div>

      {/* Filters Bar */}
      <section className="space-y-3 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 focus-within:border-[var(--copper)]">
            <Search className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" strokeWidth={1.7} />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                ru
                  ? "Поиск товара (пальто, лоферы, кофе, духи...)"
                  : "Mahsulot qidirish (palto, lofer, kofe, atir...)"
              }
              className="min-w-0 flex-1 bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear"
                className="cursor-pointer text-[var(--ink-muted)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </label>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as "name" | "price_asc" | "price_desc")}
            className="cursor-pointer rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] focus:border-[var(--copper)] focus:outline-none"
          >
            <option value="name">{ru ? "По названию" : "Nomi bo'yicha"}</option>
            <option value="price_asc">{ru ? "Сначала дешевле" : "Arzon → Qimmat"}</option>
            <option value="price_desc">{ru ? "Сначала дороже" : "Qimmat → Arzon"}</option>
          </select>
        </div>

        {/* Category & Floor pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCategory("")}
            className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
              !category
                ? "bg-[var(--ink)] text-white"
                : "border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            {ru ? "Все" : "Barchasi"}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.slug)}
              className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                category === cat.slug
                  ? "bg-[var(--ink)] text-white"
                  : "border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              {pickText(lang, cat.name_uz, cat.name_ru)}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
          <div className="flex flex-wrap items-center gap-2">
            {["", "1", "2", "3"].map((fl) => (
              <button
                key={fl || "all"}
                type="button"
                onClick={() => setFloor(fl)}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  floor === fl
                    ? "bg-[var(--copper-tint)] text-[var(--copper)] font-semibold"
                    : "border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {fl ? `${fl}-${t.floorSuffix}` : ru ? "Все этажи" : "Barcha qavat"}
              </button>
            ))}

            <label className="ml-1 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-xs font-medium text-[var(--ink)]">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="accent-[var(--copper)]"
              />
              {ru ? "Только в наличии" : "Faqat mavjud"}
            </label>
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={clearFilters}
              className="cursor-pointer text-xs font-semibold text-[var(--copper)] hover:underline"
            >
              {ru ? "Сбросить фильтры" : "Filtrni tozalash"}
            </button>
          )}
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-[var(--copper-soft)] bg-[var(--copper-tint)] p-4 text-sm text-[var(--ink)]">
          {t.loadError}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-72 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
            />
          ))}
        </div>
      ) : visibleProducts.length === 0 ? (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
          <p className="font-display text-2xl font-medium text-[var(--ink)]">
            {favoritesOnly
              ? ru
                ? "В избранном пока пусто"
                : "Sevimlilarda hozircha mahsulot yo'q"
              : ru
              ? "Товары не найдены"
              : "Mahsulotlar topilmadi"}
          </p>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            {favoritesOnly
              ? ru
                ? "Нажмите ♡ на понравившемся товаре, чтобы сохранить его."
                : "Yoqqan mahsulotdagi ♡ belgisini bosing — shu yerda saqlanadi."
              : ru
              ? "Попробуйте изменить запрос или сбросить фильтры."
              : "Qidiruv so'zini o'zgartiring yoki filtrni tozalang."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleProducts.map((item) => {
            const firstUpload = item.images && item.images.length > 0 ? item.images[0] : "";
            const imgSrc = firstUpload
              ? firstUpload.startsWith("http") || firstUpload.startsWith("/images/")
                ? toTieredImage(firstUpload, "thumb")
                : `${API_BASE_URL}${firstUpload}`
              : getProductFallbackImage(item.name_uz, item.store.category_slug, "thumb");
            const liked = isFavorite(item.id);
            const variants = item.variants || [];
            const chosenId = selectedVariants[item.id];
            const activeVariant =
              variants.length > 0
                ? variants.find((v) => v.id === chosenId) ??
                  variants.find((v) => v.stock_qty > 0) ??
                  variants[0]
                : null;
            const inCartQty = getItemQty(item.id, activeVariant?.id ?? null);
            const displayPrice = activeVariant ? activeVariant.price_uzs : item.price_uzs;

            return (
              <article
                key={item.id}
                className="group flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--copper-soft)]"
              >
                <div>
                  <div className="relative h-44 overflow-hidden bg-[var(--bg)]">
                    <Link href={`/products/${item.id}`} className="block h-full w-full">
                      <img
                        src={imgSrc}
                        alt={pickText(lang, item.name_uz, item.name_ru)}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </Link>
                    <span
                      className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-sm ${
                        item.in_stock
                          ? "bg-emerald-100/95 text-emerald-800"
                          : "bg-slate-200/95 text-slate-700"
                      }`}
                    >
                      {item.in_stock
                        ? ru
                          ? "В наличии"
                          : "Mavjud"
                        : ru
                        ? "Нет"
                        : "Tugagan"}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(item.id)}
                      aria-label={liked ? "Remove favorite" : "Add favorite"}
                      className="absolute right-3 top-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[var(--copper)] shadow-sm backdrop-blur-sm transition-transform hover:scale-105"
                    >
                      <Heart
                        className={`h-4 w-4 ${liked ? "fill-[var(--copper)]" : ""}`}
                        strokeWidth={1.9}
                      />
                    </button>
                  </div>

                  <div className="p-4 pb-0">
                    <Link
                      href={`/products/${item.id}`}
                      className="block text-base font-semibold text-[var(--ink)] hover:text-[var(--copper)]"
                    >
                      {pickText(lang, item.name_uz, item.name_ru)}
                    </Link>
                    {(item.description_uz || item.description_ru) && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--ink-muted)]">
                        {pickText(lang, item.description_uz || "", item.description_ru || "")}
                      </p>
                    )}

                    {/* Inline Variant Selector (size / volume / storage) */}
                    {variants.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {variants.map((v) => {
                          const isSelected = activeVariant?.id === v.id;
                          const out = v.stock_qty <= 0;
                          return (
                            <button
                              key={v.id}
                              type="button"
                              disabled={out}
                              onClick={() =>
                                setSelectedVariants((prev) => ({ ...prev, [item.id]: v.id }))
                              }
                              className={`cursor-pointer rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                                isSelected
                                  ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                                  : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--copper)]"
                              }`}
                            >
                              {ru ? v.label_ru : v.label_uz}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="text-lg font-semibold tabular-nums text-[var(--copper)]">
                        {displayPrice.toLocaleString("ru-RU")}{" "}
                        <span className="text-xs font-medium text-[var(--ink-muted)]">
                          {ru ? "сум" : "so'm"}
                        </span>
                      </div>

                      {item.in_stock &&
                        (inCartQty > 0 ? (
                          <div className="inline-flex items-center gap-1 rounded-full border border-[var(--copper-soft)] bg-[var(--copper-tint)] p-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                updateQty(item.id, inCartQty - 1, activeVariant?.id ?? null)
                              }
                              aria-label="Decrease"
                              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white text-[var(--ink)] shadow-sm"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-5 text-center text-xs font-bold tabular-nums text-[var(--copper)]">
                              {inCartQty}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQty(item.id, inCartQty + 1, activeVariant?.id ?? null)
                              }
                              aria-label="Increase"
                              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[var(--ink)] text-white shadow-sm"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              addItem({
                                productId: item.id,
                                variantId: activeVariant?.id ?? null,
                                variantLabelUz: activeVariant?.label_uz ?? "",
                                variantLabelRu: activeVariant?.label_ru ?? "",
                                storeSlug: item.store.slug,
                                storeName: item.store.name,
                                floorNumber: item.store.floor_number,
                                nameUz: item.name_uz,
                                nameRu: item.name_ru,
                                priceUzs: displayPrice,
                                imageUrl: imgSrc,
                              })
                            }
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--ink)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--copper)]"
                          >
                            <ShoppingBag className="h-3.5 w-3.5" />
                            {ru ? "В корзину" : "Savatga"}
                          </button>
                        ))}
                    </div>
                  </div>
                </div>

                <div className="mx-4 mb-4 mt-3.5 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-xs">
                  <Link
                    href={`/stores/${item.store.slug}`}
                    className="truncate font-semibold text-[var(--ink)] hover:text-[var(--copper)]"
                  >
                    {item.store.name} · {item.store.floor_number}-{t.floorSuffix}
                  </Link>
                  <Link
                    href={`/map?floor=${item.store.floor_number}&store=${encodeURIComponent(item.store.zone_id)}`}
                    className="inline-flex shrink-0 items-center gap-1 font-semibold text-[var(--copper)] hover:underline"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    {ru ? "На карте" : "Xaritada"}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

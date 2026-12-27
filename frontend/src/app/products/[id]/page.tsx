"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Box,
  Check,
  Heart,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import {
  API_BASE_URL,
  getProductById,
  type ProductDetailView,
} from "@/lib/api";
import { useCart } from "@/lib/cart";
import { useFavorites } from "@/lib/favorites";
import { pickText } from "@/lib/i18n";
import { getProductFallbackImage, toTieredImage } from "@/lib/media";

function resolveProductImg(
  images: string[] | undefined,
  categorySlug: string | undefined,
  tier: "thumb" | "full" = "full",
  productNameUz?: string
): string {
  const first = images && images.length > 0 ? images[0] : "";
  if (!first) return getProductFallbackImage(productNameUz, categorySlug, tier);
  if (first.startsWith("http") || first.startsWith("/images/")) return toTieredImage(first, tier);
  return `${API_BASE_URL}${first}`;
}

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const productId = params?.id || "";
  const { lang, t } = useLanguage();
  const ru = lang === "ru";
  const { addItem } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [product, setProduct] = useState<ProductDetailView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!productId) return;
    setLoading(true);
    setError(false);
    getProductById(productId)
      .then((data) => {
        setProduct(data);
        if (data.variants && data.variants.length > 0) {
          const firstAvail = data.variants.find((v) => v.stock_qty > 0) ?? data.variants[0];
          setSelectedVariantId(firstAvail.id);
        } else {
          setSelectedVariantId(null);
        }
        setQty(1);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [productId]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-6 w-36 animate-pulse rounded bg-[var(--surface-muted)]" />
        <div className="h-96 animate-pulse rounded-3xl border border-[var(--border)] bg-[var(--surface)]" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
        <h1 className="font-display text-3xl text-[var(--ink)]">
          {ru ? "Товар не найден" : "Mahsulot topilmadi"}
        </h1>
        <Link
          href="/products"
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-[var(--copper)] px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          {ru ? "К товарам" : "Mahsulotlarga qaytish"}
        </Link>
      </div>
    );
  }

  const variants = product.variants || [];
  const activeVariant = variants.find((v) => v.id === selectedVariantId) ?? null;
  const displayPrice = activeVariant ? activeVariant.price_uzs : product.price_uzs;
  const stockCount = activeVariant
    ? activeVariant.stock_qty
    : product.stock_qty ?? (product.in_stock ? 10 : 0);
  const available = stockCount > 0;
  const imgSrc = resolveProductImg(product.images, product.store.category_slug, "full", product.name_uz);
  const liked = isFavorite(product.id);

  const handleAdd = () => {
    if (!available) return;
    addItem(
      {
        productId: product.id,
        variantId: activeVariant?.id ?? null,
        variantLabelUz: activeVariant?.label_uz ?? "",
        variantLabelRu: activeVariant?.label_ru ?? "",
        storeSlug: product.store.slug,
        storeName: product.store.name,
        floorNumber: product.store.floor_number,
        nameUz: product.name_uz,
        nameRu: product.name_ru,
        priceUzs: displayPrice,
        imageUrl: imgSrc,
      },
      qty
    );
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
  };

  return (
    <div className="space-y-8">
      <Link
        href="/products"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--copper)]"
      >
        <ArrowLeft className="h-4 w-4" />
        {ru ? "Назад в каталог товаров" : "Mahsulotlar katalogiga qaytish"}
      </Link>

      <section className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-start">
          {/* Product Image */}
          <div className="relative overflow-hidden rounded-2xl bg-[var(--bg)] md:col-span-6">
            <img
              src={imgSrc}
              alt={pickText(lang, product.name_uz, product.name_ru)}
              className="aspect-[4/3] w-full object-cover"
            />
            <button
              type="button"
              onClick={() => toggleFavorite(product.id)}
              aria-label="Favorite"
              className="absolute right-3.5 top-3.5 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/92 text-[var(--copper)] shadow-sm backdrop-blur-sm"
            >
              <Heart className={`h-5 w-5 ${liked ? "fill-[var(--copper)]" : ""}`} />
            </button>
          </div>

          {/* Info & Variant Picker */}
          <div className="space-y-5 md:col-span-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/stores/${product.store.slug}`}
                  className="rounded-full bg-[var(--bg)] px-3 py-1 text-xs font-semibold text-[var(--ink)] hover:text-[var(--copper)]"
                >
                  {product.store.name} · {product.store.floor_number}-{t.floorSuffix}
                </Link>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    available
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {available
                    ? ru
                      ? `В наличии: ${stockCount} шт.`
                      : `Omborda: ${stockCount} dona`
                    : ru
                    ? "Нет в наличии"
                    : "Tugagan"}
                </span>
              </div>

              <h1 className="mt-3 font-display text-3xl font-medium text-[var(--ink)] sm:text-4xl">
                {pickText(lang, product.name_uz, product.name_ru)}
              </h1>

              {(product.description_uz || product.description_ru) && (
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
                  {pickText(lang, product.description_uz || "", product.description_ru || "")}
                </p>
              )}

              <div className="mt-4 text-3xl font-bold tabular-nums text-[var(--copper)]">
                {displayPrice.toLocaleString("ru-RU")}{" "}
                <span className="text-base font-medium text-[var(--ink-muted)]">
                  {ru ? "сум" : "so'm"}
                </span>
              </div>
            </div>

            {/* Variants (size / volume / storage) */}
            {variants.length > 0 && (
              <div className="space-y-2 border-t border-[var(--border)] pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  {ru ? "Выберите вариант" : "Variantni tanlang"}
                </p>
                <div className="flex flex-wrap gap-2">
                  {variants.map((v) => {
                    const selected = v.id === selectedVariantId;
                    const out = v.stock_qty <= 0;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        disabled={out}
                        onClick={() => {
                          setSelectedVariantId(v.id);
                          setQty(1);
                        }}
                        className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                          selected
                            ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                            : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--copper)]"
                        }`}
                      >
                        {ru ? v.label_ru : v.label_uz}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity + Add to cart */}
            <div className="flex flex-wrap items-center gap-3 border-t border-[var(--border)] pt-4">
              <div className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg)] px-2 py-1">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  disabled={!available || qty <= 1}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[var(--surface)] text-[var(--ink)] disabled:opacity-40"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-7 text-center text-sm font-bold tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, stockCount), q + 1))}
                  disabled={!available || qty >= stockCount}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[var(--surface)] text-[var(--ink)] disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={!available}
                onClick={handleAdd}
                className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white transition-colors disabled:opacity-50 ${
                  added ? "bg-emerald-600" : "bg-[var(--copper)] hover:bg-[var(--copper-hover)]"
                }`}
              >
                {added ? (
                  <>
                    <Check className="h-4 w-4" />
                    {ru ? "Добавлено в корзину" : "Savatga qo'shildi"}
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" />
                    {ru ? "Добавить в корзину" : "Savatga qo'shish"}
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <Link
                href={`/map?floor=${product.store.floor_number}&store=${encodeURIComponent(product.store.zone_id)}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--copper-soft)]"
              >
                <MapPin className="h-3.5 w-3.5 text-[var(--copper)]" />
                {t.viewOnMap}
              </Link>
              <Link
                href={`/stores/${product.store.slug}/3d`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--copper-soft)]"
              >
                <Box className="h-3.5 w-3.5 text-[var(--copper)]" />
                {ru ? "3D бутик" : "3D butik"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Related products */}
      {product.related_products && product.related_products.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-3xl font-medium text-[var(--ink)]">
            {ru ? `Другие товары в ${product.store.name}` : `${product.store.name} — boshqa mahsulotlar`}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {product.related_products.map((rp) => (
              <Link
                key={rp.id}
                href={`/products/${rp.id}`}
                className="group overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--copper-soft)]"
              >
                <img
                  src={resolveProductImg(rp.images, product.store.category_slug, "thumb", rp.name_uz)}
                  alt={pickText(lang, rp.name_uz, rp.name_ru)}
                  className="h-36 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="p-3.5">
                  <p className="line-clamp-1 text-sm font-semibold text-[var(--ink)]">
                    {pickText(lang, rp.name_uz, rp.name_ru)}
                  </p>
                  <p className="mt-1 text-sm font-bold tabular-nums text-[var(--copper)]">
                    {rp.price_uzs.toLocaleString("ru-RU")} {ru ? "сум" : "so'm"}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

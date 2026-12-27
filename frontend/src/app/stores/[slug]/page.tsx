"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Box,
  Calendar,
  Clock,
  MapPin,
  Phone,
  Send,
  Tag,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { API_BASE_URL, getStoreBySlug, trackEvent, type StoreDetail } from "@/lib/api";
import { formatShortDate, pickText } from "@/lib/i18n";
import {
  getProductFallbackImage,
  getStoreCoverImage,
  getStoreOfferingHeading,
  toTieredImage,
} from "@/lib/media";

export default function StoreDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || "";
  const { lang, t } = useLanguage();
  const [store, setStore] = useState<StoreDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(false);
    setActivePhotoIdx(0);
    getStoreBySlug(slug)
      .then((data) => {
        setStore(data);
        trackEvent({ event_type: "store_view", store_slug: data.slug });
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-6 w-44 animate-pulse rounded bg-[var(--surface-muted)]" />
        <div className="h-72 animate-pulse rounded-3xl border border-[var(--border)] bg-[var(--surface)]" />
      </div>
    );
  }

  if (error || !store) {
    return (
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
        <h1 className="font-display text-3xl text-[var(--ink)]">
          {t.noStoresTitle}
        </h1>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">{t.loadError}</p>
        <Link
          href="/stores"
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-[var(--copper)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--copper-hover)]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.backToStores}
        </Link>
      </div>
    );
  }

  const categoryName = pickText(lang, store.category.name_uz, store.category.name_ru);
  const description = pickText(lang, store.description_uz, store.description_ru);
  const floorLabel = `${store.floor.number}-${t.floorSuffix}`;
  const tgUrl = store.telegram_handle
    ? `https://t.me/${store.telegram_handle.replace(/^@/, "")}`
    : "";

  const gallery: Array<{ thumb: string; full: string; alt: string }> = [];
  const seenFull = new Set<string>();
  const addPhoto = (thumb: string, full: string, alt: string) => {
    if (!full || seenFull.has(full) || gallery.length >= 4) return;
    seenFull.add(full);
    gallery.push({ thumb, full, alt });
  };

  addPhoto(
    getStoreCoverImage(store.slug, store.category.slug, "thumb", store.cover_url),
    getStoreCoverImage(store.slug, store.category.slug, "full", store.cover_url),
    store.name
  );

  for (const item of store.products || []) {
    if (gallery.length >= 4) break;
    const itemName = pickText(lang, item.name_uz, item.name_ru);
    if (item.images && item.images.length > 0) {
      for (const raw of item.images) {
        if (gallery.length >= 4) break;
        const isLocalOrHttp = raw.startsWith("http") || raw.startsWith("/images/");
        const thumb = isLocalOrHttp ? toTieredImage(raw, "thumb") : `${API_BASE_URL}${raw}`;
        const full = isLocalOrHttp ? toTieredImage(raw, "full") : `${API_BASE_URL}${raw}`;
        addPhoto(thumb, full, itemName);
      }
    } else {
      const full = getProductFallbackImage(item.name_uz, store.category.slug, "full");
      if (!full.includes("/images/cat-")) {
        const thumb = getProductFallbackImage(item.name_uz, store.category.slug, "thumb");
        addPhoto(thumb, full, itemName);
      }
    }
  }

  const activePhoto = gallery[Math.min(activePhotoIdx, gallery.length - 1)] ?? gallery[0];

  return (
    <div className="space-y-8">
      <Link
        href="/stores"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--copper)]"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.7} />
        {t.backToStores}
      </Link>

      <section className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-center">
          <div className="space-y-3 md:col-span-5">
            <div className="relative flex h-56 items-end overflow-hidden rounded-2xl bg-[var(--bg)] md:h-72">
              <img
                src={activePhoto.full}
                alt={activePhoto.alt}
                className="absolute inset-0 h-full w-full object-cover transition-opacity duration-300"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#131823]/78 via-[#131823]/22 to-transparent"
              />
              <span className="relative z-10 p-6 font-display text-4xl font-medium tracking-[0.06em] text-white drop-shadow-sm sm:text-5xl">
                {store.name}
              </span>
            </div>

            {gallery.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {gallery.map((photo, idx) => {
                  const isActive = idx === Math.min(activePhotoIdx, gallery.length - 1);
                  return (
                    <button
                      key={photo.full}
                      type="button"
                      onClick={() => setActivePhotoIdx(idx)}
                      aria-label={`${store.name} ${idx + 1}`}
                      className={`relative aspect-[16/10] cursor-pointer overflow-hidden rounded-xl border-2 transition-all ${
                        isActive
                          ? "border-[var(--copper)] ring-2 ring-[var(--copper)]/25"
                          : "border-transparent opacity-75 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={photo.thumb}
                        alt={photo.alt}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="min-w-0 md:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[var(--bg)] px-3 py-1 text-xs font-medium text-[var(--ink-muted)]">
                {categoryName}
              </span>
              <span className="rounded-full bg-[var(--copper-tint)] px-3 py-1 text-xs font-semibold text-[var(--copper)]">
                {floorLabel}
              </span>
            </div>

            <h1 className="mt-4 font-display text-4xl font-medium text-[var(--ink)] sm:text-5xl">
              {store.name}
            </h1>

            {description && (
              <p className="mt-3 text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
                {description}
              </p>
            )}

            <dl className="mt-6 grid grid-cols-1 gap-3 border-t border-[var(--border)] pt-5 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--copper)]" strokeWidth={1.8} />
                <div>
                  <dt className="text-xs text-[var(--ink-muted)]">{t.workingHours}</dt>
                  <dd className="font-medium text-[var(--ink)]">{store.working_hours}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--copper)]" strokeWidth={1.8} />
                <div>
                  <dt className="text-xs text-[var(--ink-muted)]">{t.location}</dt>
                  <dd className="font-medium text-[var(--ink)]">
                    {floorLabel}
                  </dd>
                </div>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link
                href={`/map?floor=${store.floor.number}&store=${encodeURIComponent(store.zone_id)}`}
                className="inline-flex items-center gap-2 rounded-full bg-[var(--copper)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--copper-hover)]"
              >
                <MapPin className="h-4 w-4" strokeWidth={1.8} />
                {t.viewOnMap}
              </Link>
              <Link
                href={`/stores/${store.slug}/3d`}
                className="inline-flex items-center gap-2 rounded-full bg-[var(--ink)] px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              >
                <Box className="h-4 w-4" strokeWidth={1.8} />
                {lang === "ru" ? "3D бутик" : "3D butik"}
              </Link>
              {store.phone && (
                <a
                  href={`tel:${store.phone.replace(/\s+/g, "")}`}
                  onClick={() =>
                    trackEvent({ event_type: "contact_click", store_slug: store.slug })
                  }
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg)] px-5 py-2.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--copper-soft)]"
                >
                  <Phone className="h-4 w-4" strokeWidth={1.7} />
                  {t.callStore}
                </a>
              )}
              {tgUrl && (
                <a
                  href={tgUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg)] px-5 py-2.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--copper-soft)]"
                >
                  <Send className="h-4 w-4" strokeWidth={1.7} />
                  {t.openTelegram}
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Products showcase */}
      {store.products && store.products.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-3xl font-medium text-[var(--ink)]">
            {getStoreOfferingHeading(store.slug, store.category.slug, lang)}
          </h2>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {store.products.map((item) => {
              const firstImg = item.images && item.images.length > 0 ? item.images[0] : "";
              const imgSrc = firstImg
                ? firstImg.startsWith("http") || firstImg.startsWith("/images/")
                  ? toTieredImage(firstImg, "thumb")
                  : `${API_BASE_URL}${firstImg}`
                : getProductFallbackImage(item.name_uz, store.category.slug, "thumb");
              return (
                <Link
                  key={item.id}
                  href={`/products/${item.id}`}
                  className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--copper-soft)]"
                >
                  <img
                    src={imgSrc}
                    alt={pickText(lang, item.name_uz, item.name_ru)}
                    loading="lazy"
                    className="h-44 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[var(--ink)] group-hover:text-[var(--copper)]">
                        {pickText(lang, item.name_uz, item.name_ru)}
                      </h3>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          item.in_stock
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {item.in_stock
                          ? lang === "ru"
                            ? "В наличии"
                            : "Mavjud"
                          : lang === "ru"
                          ? "Нет"
                          : "Tugagan"}
                      </span>
                    </div>
                    {(item.description_uz || item.description_ru) && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--ink-muted)]">
                        {pickText(lang, item.description_uz || "", item.description_ru || "")}
                      </p>
                    )}
                    <div className="mt-3 text-lg font-semibold tabular-nums text-[var(--copper)]">
                      {item.price_uzs.toLocaleString("ru-RU")}{" "}
                      <span className="text-xs font-medium text-[var(--ink-muted)]">
                        {lang === "ru" ? "сум" : "so'm"}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Active Promotions for this store */}
      <section className="space-y-4">
        <h2 className="font-display text-3xl font-medium text-[var(--ink)]">
          {t.storePromosTitle}
        </h2>
        {store.active_promotions.length === 0 ? (
          <p className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-sm text-[var(--ink-muted)]">
            {t.noPromosNow}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {store.active_promotions.map((promo) => (
              <article
                key={promo.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--copper)] px-3 py-1 text-xs font-semibold text-white">
                    <Tag className="h-3 w-3" />
                    {promo.discount_label || t.promoBadge}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                    <Calendar className="h-3.5 w-3.5" />
                    {t.validUntil(formatShortDate(promo.ends_at, lang))}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-2xl font-medium text-[var(--ink)]">
                  {pickText(lang, promo.title_uz, promo.title_ru)}
                </h3>
                <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
                  {pickText(lang, promo.description_uz, promo.description_ru)}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Box, Clock, MapPin } from "lucide-react";
import BoutiqueViewer3D from "@/components/BoutiqueViewer3D";
import { useLanguage } from "@/components/LanguageProvider";
import { getStoreBySlug, type StoreDetail } from "@/lib/api";
import { getBoutiqueModel } from "@/lib/boutique3d";
import { pickText } from "@/lib/i18n";

export default function StoreBoutique3DPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || "";
  const { lang, t } = useLanguage();

  const [store, setStore] = useState<StoreDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const modelInfo = getBoutiqueModel(slug);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(false);
    getStoreBySlug(slug)
      .then((data) => setStore(data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-6 w-40 animate-pulse rounded bg-[var(--surface-muted)]" />
        <div className="h-[520px] animate-pulse rounded-3xl border border-[var(--border)] bg-[var(--surface)]" />
      </div>
    );
  }

  if (error || !store) {
    return (
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
        <h1 className="font-display text-3xl text-[var(--ink)]">{t.noStoresTitle}</h1>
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
  const floorLabel = `${store.floor.number}-${t.floorSuffix}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/stores/${store.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--copper)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.7} />
          {lang === "ru" ? `Назад к ${store.name}` : `${store.name} sahifasiga qaytish`}
        </Link>

        <Link
          href={`/map-3d?floor=${store.floor.number}&store=${encodeURIComponent(store.zone_id)}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--copper-soft)]"
        >
          <MapPin className="h-3.5 w-3.5 text-[var(--copper)]" strokeWidth={1.8} />
          {lang === "ru" ? "На 3D карте этажа" : "Qavatning 3D xaritasida ko'rish"}
        </Link>
      </div>

      {/* Header card */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-6 py-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--copper-tint)] px-3 py-1 text-xs font-semibold text-[var(--copper)]">
                <Box className="h-3.5 w-3.5" strokeWidth={1.8} />
                {lang === "ru" ? "3D бутик" : "3D butik"}
              </span>
              <span className="rounded-full bg-[var(--bg)] px-3 py-1 text-xs font-medium text-[var(--ink-muted)]">
                {categoryName}
              </span>
              <span className="rounded-full bg-[var(--bg)] px-3 py-1 text-xs font-medium text-[var(--ink-muted)]">
                {floorLabel}
              </span>
            </div>
            <h1 className="mt-3 font-display text-3xl font-medium text-[var(--ink)] sm:text-4xl">
              {store.name}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--ink-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[var(--copper)]" />
              {store.working_hours}
            </span>
            {modelInfo && (
              <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 font-medium tabular-nums text-[var(--ink)]">
                {modelInfo.dimensions}
              </span>
            )}
          </div>
        </div>
      </section>

      {modelInfo ? (
        <BoutiqueViewer3D
          modelUrl={modelInfo.modelUrl}
          storeName={store.name}
          lang={lang}
        />
      ) : (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--copper-tint)] text-[var(--copper)]">
            <Box className="h-6 w-6" strokeWidth={1.7} />
          </div>
          <h2 className="mt-4 font-display text-2xl font-medium text-[var(--ink)]">
            {lang === "ru"
              ? "3D модель этого бутика скоро появится"
              : "Ushbu butikning 3D modeli tez orada qo'shiladi"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-muted)]">
            {lang === "ru"
              ? "Пока вы можете посмотреть расположение магазина на общей 3D карте торгового центра."
              : "Hozircha do'konning joylashuvini savdo majmuasining umumiy 3D xaritasida ko'rishingiz mumkin."}
          </p>
          <Link
            href={`/map-3d?floor=${store.floor.number}&store=${encodeURIComponent(store.zone_id)}`}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[var(--copper)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--copper-hover)]"
          >
            <MapPin className="h-4 w-4" />
            {lang === "ru" ? "Открыть 3D карту" : "3D xaritani ochish"}
          </Link>
        </div>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { MapPin, Tag } from "lucide-react";
import type { Store } from "@/lib/api";
import { pickText } from "@/lib/i18n";
import { getStoreCoverImage } from "@/lib/media";
import { useLanguage } from "./LanguageProvider";

export function StoreCard({ store }: { store: Store }) {
  const { lang, t } = useLanguage();
  const categoryName = pickText(lang, store.category.name_uz, store.category.name_ru);
  const floorLabel = `${store.floor.number}-${t.floorSuffix}`;
  const imageSrc = getStoreCoverImage(store.slug, store.category.slug, "thumb", store.cover_url);

  return (
    <article className="group flex h-full min-w-0 flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--copper-soft)]">
      <div>
        <Link
          href={`/stores/${store.slug}`}
          className="relative flex h-36 items-end overflow-hidden rounded-xl bg-[var(--bg)]"
        >
          <img
            src={imageSrc}
            alt={store.name}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#131823]/75 via-[#131823]/20 to-transparent"
          />
          {store.active_promo_count > 0 && (
            <span className="absolute right-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-[var(--copper)] px-2.5 py-0.5 text-[11px] font-medium text-white shadow-sm">
              <Tag className="h-3 w-3" strokeWidth={2} />
              {t.promoBadge}
            </span>
          )}
          <span className="relative z-10 px-3.5 pb-3 font-display text-2xl font-medium tracking-[0.04em] text-white drop-shadow-sm">
            {store.name}
          </span>
        </Link>

        <div className="mt-3.5 min-w-0">
          <Link
            href={`/stores/${store.slug}`}
            className="block truncate text-base font-semibold text-[var(--ink)] transition-colors hover:text-[var(--copper)]"
          >
            {store.name}
          </Link>
          <p className="mt-0.5 truncate text-sm text-[var(--ink-muted)]">
            {categoryName}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
        <span className="inline-flex items-center rounded-lg bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--ink)]">
          {floorLabel}
        </span>
        <Link
          href={`/map?floor=${store.floor.number}&store=${encodeURIComponent(store.zone_id)}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--copper)] hover:text-[var(--copper-hover)] hover:underline"
        >
          <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
          <span>{t.viewOnMap}</span>
        </Link>
      </div>
    </article>
  );
}

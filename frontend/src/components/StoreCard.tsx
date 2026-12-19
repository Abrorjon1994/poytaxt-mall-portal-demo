"use client";

import Link from "next/link";
import { MapPin, Tag } from "lucide-react";
import type { Store } from "@/lib/api";
import { pickText } from "@/lib/i18n";
import { useLanguage } from "./LanguageProvider";

export function StoreCard({ store }: { store: Store }) {
  const { lang, t } = useLanguage();
  const categoryName = pickText(lang, store.category.name_uz, store.category.name_ru);
  const floorLabel = `${store.floor.number}-${t.floorSuffix}`;

  return (
    <article className="group flex min-w-0 flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--copper-soft)]">
      <div>
        <Link
          href={`/stores/${store.slug}`}
          className="relative flex h-28 items-center justify-center rounded-xl bg-[var(--bg)] px-4 text-center transition-colors group-hover:bg-[var(--surface-muted)]"
        >
          {store.active_promo_count > 0 && (
            <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[var(--copper)] px-2.5 py-0.5 text-[11px] font-medium text-white">
              <Tag className="h-3 w-3" strokeWidth={2} />
              {t.promoBadge}
            </span>
          )}
          <span className="font-display text-2xl font-medium tracking-[0.06em] text-[var(--ink)]">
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
          {floorLabel} · {store.zone_id}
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

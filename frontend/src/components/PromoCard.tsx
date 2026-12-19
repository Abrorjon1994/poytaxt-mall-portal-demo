"use client";

import Link from "next/link";
import { ArrowRight, Calendar } from "lucide-react";
import type { Promotion } from "@/lib/api";
import { formatShortDate, pickText } from "@/lib/i18n";
import { useLanguage } from "./LanguageProvider";

export function PromoCard({ promo }: { promo: Promotion }) {
  const { lang, t } = useLanguage();
  const title = pickText(lang, promo.title_uz, promo.title_ru);
  const desc = pickText(lang, promo.description_uz, promo.description_ru);

  return (
    <article className="flex min-w-0 flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--copper-soft)]">
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center rounded-full bg-[var(--copper)] px-3 py-1 text-xs font-semibold text-white">
            {promo.discount_label || t.promoBadge}
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)]">
            <Calendar className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            {t.validUntil(formatShortDate(promo.ends_at, lang))}
          </span>
        </div>

        <h3 className="mt-4 font-display text-2xl font-medium leading-tight text-[var(--ink)]">
          {title}
        </h3>
        {desc && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--ink-muted)]">
            {desc}
          </p>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[var(--ink)]">
            {promo.store.name}
          </p>
          <p className="text-xs text-[var(--ink-muted)]">
            {promo.store.floor_number}-{t.floorSuffix} · {promo.store.zone_id}
          </p>
        </div>
        <Link
          href={`/stores/${promo.store.slug}`}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--copper)] hover:text-[var(--copper-hover)] hover:underline"
        >
          <span>{t.storeDetails}</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
        </Link>
      </div>
    </article>
  );
}

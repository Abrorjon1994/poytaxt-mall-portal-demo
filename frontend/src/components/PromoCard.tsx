"use client";

import Link from "next/link";
import { ArrowRight, Calendar } from "lucide-react";
import type { Promotion } from "@/lib/api";
import { formatShortDate, pickText } from "@/lib/i18n";
import { getCategoryImage } from "@/lib/media";
import { useLanguage } from "./LanguageProvider";

export function PromoCard({ promo }: { promo: Promotion }) {
  const { lang, t } = useLanguage();
  const title = pickText(lang, promo.title_uz, promo.title_ru);
  const desc = pickText(lang, promo.description_uz, promo.description_ru);
  const imageSrc = promo.banner_url || getCategoryImage(promo.store.category_slug);

  return (
    <article className="group flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--copper-soft)]">
      <div>
        <Link
          href={`/stores/${promo.store.slug}`}
          className="relative block h-36 overflow-hidden bg-[var(--bg)]"
        >
          <img
            src={imageSrc}
            alt={title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#131823]/55 via-transparent to-[#131823]/25"
          />
          <span className="absolute left-3 top-3 inline-flex items-center rounded-full bg-[var(--copper)] px-3 py-1 text-xs font-semibold text-white shadow-sm">
            {promo.discount_label || t.promoBadge}
          </span>
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium text-[var(--ink)] backdrop-blur-sm">
            <Calendar className="h-3 w-3 shrink-0 text-[var(--copper)]" strokeWidth={1.8} />
            {t.validUntil(formatShortDate(promo.ends_at, lang))}
          </span>
        </Link>

        <div className="p-5 pb-0">
          <h3 className="font-display text-2xl font-medium leading-tight text-[var(--ink)]">
            {title}
          </h3>
          {desc && (
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--ink-muted)]">
              {desc}
            </p>
          )}
        </div>
      </div>

      <div className="mx-5 mb-5 mt-5 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[var(--ink)]">
            {promo.store.name}
          </p>
          <p className="text-xs text-[var(--ink-muted)]">
            {promo.store.floor_number}-{t.floorSuffix}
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

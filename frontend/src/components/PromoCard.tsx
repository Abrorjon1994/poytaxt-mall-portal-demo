"use client";

import Link from "next/link";
import { ArrowRight, Calendar, Flame } from "lucide-react";
import type { Promotion } from "@/lib/api";
import { formatShortDate, pickText } from "@/lib/i18n";
import { getStoreCoverImage } from "@/lib/media";
import { useLanguage } from "./LanguageProvider";

function getDaysLeft(endsAt: string): number {
  const diffMs = new Date(endsAt).getTime() - Date.now();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function PromoCard({ promo }: { promo: Promotion }) {
  const { lang, t } = useLanguage();
  const ru = lang === "ru";
  const title = pickText(lang, promo.title_uz, promo.title_ru);
  const desc = pickText(lang, promo.description_uz, promo.description_ru);
  const imageSrc =
    promo.banner_url ||
    getStoreCoverImage(promo.store.slug, promo.store.category_slug, "thumb");
  const daysLeft = getDaysLeft(promo.ends_at);
  const isUrgent = daysLeft <= 7;

  const dateLabel =
    isUrgent && daysLeft <= 0
      ? ru
        ? "Последний день"
        : "Bugun tugaydi"
      : isUrgent
      ? ru
        ? `Осталось ${daysLeft} дн.`
        : `${daysLeft} kun qoldi`
      : t.validUntil(formatShortDate(promo.ends_at, lang));

  return (
    <article className="group relative flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-[#DFD2C0] bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#B43E2B]/40 hover:shadow-xl">
      {/* Subtle luxury top accent stripe pinned flush above the photo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-1 bg-gradient-to-r from-[#B43E2B] via-[var(--copper)] to-[#D8A56A]"
      />

      <div>
        <Link
          href={`/stores/${promo.store.slug}`}
          className="relative block h-44 overflow-hidden bg-[var(--bg)]"
        >
          <img
            src={imageSrc}
            alt={title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#131823]/60 via-transparent to-[#131823]/30"
          />
          <span className="absolute left-3.5 top-3.5 inline-flex items-center rounded-full bg-[#B43E2B] px-3.5 py-1.5 text-sm font-bold tracking-tight text-white shadow-lg ring-2 ring-white/40">
            {promo.discount_label || t.promoBadge}
          </span>
          <span
            className={`absolute right-3.5 top-3.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm backdrop-blur-sm ${
              isUrgent
                ? "bg-[#FEF3C7]/95 text-[#92400E] ring-1 ring-[#F59E0B]/40"
                : "bg-white/95 text-[var(--ink)]"
            }`}
          >
            {isUrgent ? (
              <Flame className="h-3 w-3 shrink-0 text-[#D97706]" strokeWidth={2} />
            ) : (
              <Calendar className="h-3 w-3 shrink-0 text-[var(--copper)]" strokeWidth={1.8} />
            )}
            {dateLabel}
          </span>
        </Link>

        <div className="p-5 pb-0">
          <h3 className="text-lg font-semibold leading-snug tracking-tight text-[var(--ink)] transition-colors group-hover:text-[#9A3423]">
            {title}
          </h3>
          {desc && (
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--ink-muted)]">
              {desc}
            </p>
          )}
        </div>
      </div>

      <div className="mx-5 mb-5 mt-5 flex items-center justify-between gap-2 border-t border-[#ECE4D8] pt-3.5">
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
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FAF3EB] px-3.5 py-1.5 text-xs font-semibold text-[#9A3423] transition-colors group-hover:bg-[#B43E2B] group-hover:text-white"
        >
          <span>{ru ? "Подробнее" : "Aksiyani ko'rish"}</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
        </Link>
      </div>
    </article>
  );
}

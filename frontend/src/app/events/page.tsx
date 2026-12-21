"use client";

import { useEffect, useState } from "react";
import { Calendar, MapPin } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { getEvents, type EventItem } from "@/lib/api";
import { formatShortDate, pickText } from "@/lib/i18n";
import { HERO_IMAGE } from "@/lib/media";

const TYPE_LABELS: Record<EventItem["event_type"], { uz: string; ru: string }> = {
  holiday: { uz: "Bayram", ru: "Праздник" },
  music: { uz: "Musiqa", ru: "Музыка" },
  kids: { uz: "Bolalar", ru: "Детям" },
  fashion: { uz: "Moda", ru: "Мода" },
  market: { uz: "Yarmarka", ru: "Ярмарка" },
};

export default function EventsPage() {
  const { lang, t } = useLanguage();
  const ru = lang === "ru";
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = () => {
    setLoading(true);
    setError(false);
    getEvents()
      .then(setEvents)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl font-medium text-[var(--ink)] sm:text-5xl">
          {ru ? "События и праздники" : "Tadbirlar va bayramlar"}
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          {ru
            ? "Живая музыка, детские мастер-классы, показы мод и праздничные ярмарки в Poytaxt"
            : "Poytaxt savdo majmuasidagi konsertlar, master-klasslar, moda kechalari va bayram dasturlari"}
        </p>
      </div>

      {error && (
        <div className="rounded-2xl border border-[var(--copper-soft)] bg-[var(--copper-tint)] p-4 text-sm text-[var(--ink)]">
          {t.loadError}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-3xl border border-[var(--border)] bg-[var(--surface)]"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--ink-muted)]">
          {ru ? "Ближайших событий пока нет." : "Yaqin orada rejalashtirilgan tadbirlar yo'q."}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {events.map((ev) => {
            const typeLabel = TYPE_LABELS[ev.event_type] ?? TYPE_LABELS.holiday;
            return (
              <article
                key={ev.id}
                className="group overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--copper-soft)]"
              >
                <div className="relative h-48 overflow-hidden bg-[var(--bg)]">
                  <img
                    src={ev.image_url || HERO_IMAGE}
                    alt={pickText(lang, ev.title_uz, ev.title_ru)}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#131823]/65 via-transparent to-[#131823]/20"
                  />
                  <span className="absolute left-4 top-4 rounded-full bg-[var(--copper)] px-3 py-1 text-xs font-semibold text-white shadow-sm">
                    {ru ? typeLabel.ru : typeLabel.uz}
                  </span>
                  <span className="absolute bottom-3 left-4 inline-flex items-center gap-1.5 rounded-full bg-white/92 px-3 py-1 text-xs font-semibold text-[var(--ink)] backdrop-blur-sm">
                    <Calendar className="h-3.5 w-3.5 text-[var(--copper)]" />
                    {formatShortDate(ev.starts_at, lang)}
                  </span>
                </div>

                <div className="p-5">
                  <h2 className="font-display text-2xl font-medium text-[var(--ink)]">
                    {pickText(lang, ev.title_uz, ev.title_ru)}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                    {pickText(lang, ev.description_uz, ev.description_ru)}
                  </p>
                  <div className="mt-4 flex items-center gap-1.5 border-t border-[var(--border)] pt-3 text-xs font-medium text-[var(--ink)]">
                    <MapPin className="h-3.5 w-3.5 text-[var(--copper)]" />
                    {pickText(lang, ev.location_uz, ev.location_ru)}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { PromoCard } from "@/components/PromoCard";
import { getPromotions, type Promotion } from "@/lib/api";

export default function PromosPage() {
  const { t } = useLanguage();
  const [promos, setPromos] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = () => {
    setLoading(true);
    setError(false);
    getPromotions()
      .then(setPromos)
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
          {t.promosTitle}
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">{t.promosSubtitle}</p>
      </div>

      {error && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-[var(--copper-soft)] bg-[var(--copper-tint)] p-4 sm:flex-row sm:items-center">
          <p className="text-sm text-[var(--ink)]">{t.loadError}</p>
          <button
            type="button"
            onClick={load}
            className="cursor-pointer rounded-full bg-[var(--copper)] px-4 py-1.5 text-xs font-semibold text-white"
          >
            {t.retry}
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-52 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
            />
          ))}
        </div>
      ) : promos.length === 0 ? (
        <p className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--ink-muted)]">
          {t.promosEmpty}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {promos.map((promo) => (
            <PromoCard key={promo.id} promo={promo} />
          ))}
        </div>
      )}
    </div>
  );
}

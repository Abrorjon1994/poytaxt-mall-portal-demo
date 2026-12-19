"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, MapPin } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

function MapBridgeContent() {
  const searchParams = useSearchParams();
  const { t } = useLanguage();
  const floor = searchParams.get("floor") || "1";
  const storeZone = searchParams.get("store") || "";

  return (
    <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10">
      <span className="inline-flex items-center rounded-full bg-[var(--copper-tint)] px-3 py-1 text-xs font-semibold text-[var(--copper)]">
        {t.mapStageBadge}
      </span>
      <h1 className="mt-4 font-display text-4xl font-medium text-[var(--ink)] sm:text-5xl">
        {t.mapStageTitle}
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
        {t.mapStageDesc}
      </p>

      {storeZone && (
        <div className="mt-6 inline-flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-sm font-medium text-[var(--ink)]">
          <MapPin className="h-4 w-4 text-[var(--copper)]" strokeWidth={1.8} />
          <span>
            {t.selectedZone}: {floor}-{t.floorSuffix} · {storeZone}
          </span>
        </div>
      )}

      <div className="mt-8">
        <Link
          href="/stores"
          className="inline-flex items-center gap-2 rounded-full bg-[var(--ink)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.backToStores}
        </Link>
      </div>
    </section>
  );
}

export default function MapPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-[var(--surface)]" />}>
      <MapBridgeContent />
    </Suspense>
  );
}

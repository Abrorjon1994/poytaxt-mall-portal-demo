"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Box,
  Clock,
  Navigation,
  Phone,
  QrCode,
  Send,
  Tag,
} from "lucide-react";
import { FloorMapSvg } from "@/components/FloorMapSvg";
import { useLanguage } from "@/components/LanguageProvider";
import { getFloors, getStores, type Floor, type Store } from "@/lib/api";
import { getFloorLayout } from "@/lib/floorMapData";
import { pickText } from "@/lib/i18n";

function MapPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang, t } = useLanguage();

  const paramFloor = Number(searchParams.get("floor") || "1");
  const initialFloor = [1, 2, 3].includes(paramFloor) ? paramFloor : 1;
  const queryStore = (searchParams.get("store") || "").toUpperCase();
  const queryFrom = searchParams.get("from") || "";

  const [floors, setFloors] = useState<Floor[]>([]);
  const [selectedFloor, setSelectedFloor] = useState(initialFloor);
  const [stores, setStores] = useState<Store[]>([]);
  const [selectedZoneId, setSelectedZoneId] = useState(
    queryStore || getFloorLayout(initialFloor).zones[0].zoneId
  );
  const [startNodeId, setStartNodeId] = useState<string>(queryFrom);
  const [showRoute, setShowRoute] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    getFloors()
      .then(setFloors)
      .catch(() => {
        // fallback tabs still work
      });
  }, []);

  const loadStoresForFloor = useCallback((floorNum: number, preferredZone?: string) => {
    setLoading(true);
    setError(false);
    getStores({ floor: floorNum })
      .then((data) => {
        setStores(data);
        if (preferredZone) {
          setSelectedZoneId(preferredZone);
        } else {
          const layout = getFloorLayout(floorNum);
          setSelectedZoneId(layout.zones[0].zoneId);
        }
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadStoresForFloor(selectedFloor, queryStore || undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectFloor = (floorNum: number) => {
    if (floorNum === selectedFloor) return;
    const firstZone = getFloorLayout(floorNum).zones[0].zoneId;
    setSelectedFloor(floorNum);
    setStartNodeId("");
    setShowRoute(true);
    setSelectedZoneId(firstZone);
    loadStoresForFloor(floorNum, firstZone);
    router.replace(`/map?floor=${floorNum}&store=${encodeURIComponent(firstZone)}`, {
      scroll: false,
    });
  };

  const handleSelectZone = (zoneId: string) => {
    setSelectedZoneId(zoneId);
    setShowRoute(true);
    router.replace(
      `/map?floor=${selectedFloor}&store=${encodeURIComponent(zoneId)}`,
      { scroll: false }
    );
  };

  const selectedStore = useMemo(
    () =>
      stores.find(
        (s) => s.zone_id.toUpperCase() === selectedZoneId.toUpperCase()
      ) || null,
    [stores, selectedZoneId]
  );

  const floorTabs =
    floors.length > 0
      ? [...floors].sort((a, b) => a.number - b.number).map((f) => f.number)
      : [1, 2, 3];

  const startOptions = useMemo(() => {
    if (selectedFloor === 1) {
      return [
        { id: "entrance", label: t.entranceLabel },
        { id: "lift-w", label: `${t.liftLabel} 1` },
        { id: "lift-e", label: `${t.liftLabel} 2` },
        { id: "escalator", label: t.escalatorLabel },
      ];
    }
    return [
      { id: "", label: t.startAuto },
      { id: "lift-w", label: `${t.liftLabel} 1` },
      { id: "lift-e", label: `${t.liftLabel} 2` },
      { id: "escalator", label: t.escalatorLabel },
    ];
  }, [selectedFloor, t]);

  const tgUrl = selectedStore?.telegram_handle
    ? `https://t.me/${selectedStore.telegram_handle.replace(/^@/, "")}`
    : "";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center rounded-full bg-[var(--copper-tint)] px-3 py-1 text-xs font-semibold text-[var(--copper)]">
            {selectedFloor}-{t.floorSuffix} · {stores.length > 0 ? t.storesCount(stores.length) : t.mapStageBadge}
          </span>
          <h1 className="mt-2 font-display text-4xl font-medium text-[var(--ink)] sm:text-5xl">
            {t.mapStageTitle}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--ink-muted)]">
            {t.mapStageDesc}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/map-3d?floor=${selectedFloor}&store=${encodeURIComponent(selectedZoneId)}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--copper-soft)] sm:text-sm"
          >
            <Box className="h-4 w-4 text-[var(--copper)]" strokeWidth={1.8} />
            <span>{lang === "ru" ? "3D вид" : "3D ko'rinish"}</span>
          </Link>

          {/* Uniform Floor Selector Tabs */}
        <div
          className="inline-flex shrink-0 items-center rounded-full border border-[var(--border)] bg-[var(--surface)] p-1"
          role="tablist"
          aria-label="Floors"
        >
          {floorTabs.map((num) => {
            const active = num === selectedFloor;
            return (
              <button
                key={num}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectFloor(num)}
                className={`min-w-[88px] cursor-pointer whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  active
                    ? "bg-[var(--ink)] text-white"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {num}-{t.floorSuffix}
              </button>
            );
          })}
        </div>
        </div>
      </div>

      {error && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-[var(--copper-soft)] bg-[var(--copper-tint)] p-4 sm:flex-row sm:items-center">
          <p className="text-sm text-[var(--ink)]">{t.loadError}</p>
          <button
            type="button"
            onClick={() => loadStoresForFloor(selectedFloor, selectedZoneId)}
            className="cursor-pointer rounded-full bg-[var(--copper)] px-4 py-1.5 text-xs font-semibold text-white"
          >
            {t.retry}
          </button>
        </div>
      )}

      {/* Map + Synced Store Detail Panel */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-8">
          <FloorMapSvg
            key={selectedFloor}
            floorNumber={selectedFloor}
            stores={stores}
            selectedZoneId={selectedZoneId}
            showRoute={showRoute}
            startNodeId={startNodeId || undefined}
            onSelectZone={handleSelectZone}
          />
        </div>

        <aside className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 lg:col-span-4">
          {loading ? (
            <div className="h-56 animate-pulse rounded-2xl bg-[var(--bg)]" />
          ) : selectedStore ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-[var(--copper-tint)] px-3 py-1 text-xs font-semibold text-[var(--copper)]">
                  {selectedStore.floor.number}-{t.floorSuffix}
                </span>
                {selectedStore.active_promo_count > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--copper)] px-2.5 py-1 text-xs font-medium text-white">
                    <Tag className="h-3 w-3" />
                    {t.promoBadge}
                  </span>
                )}
              </div>

              <div>
                <h2 className="font-display text-3xl font-medium text-[var(--ink)]">
                  {selectedStore.name}
                </h2>
                <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
                  {pickText(
                    lang,
                    selectedStore.category.name_uz,
                    selectedStore.category.name_ru
                  )}
                </p>
              </div>

              <div className="flex items-center gap-2 text-sm text-[var(--ink)]">
                <Clock
                  className="h-4 w-4 shrink-0 text-[var(--copper)]"
                  strokeWidth={1.8}
                />
                <span>{selectedStore.working_hours}</span>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                  {t.startPointLabel}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {startOptions.map((opt) => {
                    const active = startNodeId === opt.id;
                    return (
                      <button
                        key={opt.id || "auto"}
                        type="button"
                        onClick={() => {
                          setStartNodeId(opt.id);
                          setShowRoute(true);
                        }}
                        className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                          active
                            ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                            : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--copper-soft)]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowRoute((v) => !v)}
                className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition-colors ${
                  showRoute
                    ? "border border-[var(--ink)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--bg)]"
                    : "bg-[var(--copper)] text-white hover:bg-[var(--copper-hover)]"
                }`}
              >
                <Navigation className="h-4 w-4" strokeWidth={1.8} />
                {showRoute ? t.hideRoute : t.showRoute}
              </button>

              <div className="grid grid-cols-2 gap-2">
                {selectedStore.phone && (
                  <a
                    href={`tel:${selectedStore.phone.replace(/\s+/g, "")}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--copper-soft)]"
                  >
                    <Phone className="h-3.5 w-3.5" strokeWidth={1.8} />
                    {t.phone}
                  </a>
                )}
                {tgUrl && (
                  <a
                    href={tgUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--copper-soft)]"
                  >
                    <Send className="h-3.5 w-3.5" strokeWidth={1.8} />
                    {t.telegram}
                  </a>
                )}
              </div>

              <Link
                href={`/stores/${selectedStore.slug}`}
                className="inline-flex w-full items-center justify-center gap-1.5 border-t border-[var(--border)] pt-3.5 text-sm font-semibold text-[var(--copper)] hover:text-[var(--copper-hover)] hover:underline"
              >
                <span>{t.storeDetails}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
              </Link>
            </div>
          ) : (
            <p className="text-sm text-[var(--ink-muted)]">{t.mapHintSelect}</p>
          )}
        </aside>
      </div>

      {/* Quick-jump store chips — wraps neatly onto rows, nothing hidden or clipped */}
      {stores.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              {t.quickJump}
            </h2>
            <Link
              href="/qr"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--copper)] transition-colors hover:border-[var(--copper-soft)]"
            >
              <QrCode className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>{t.qrDemoLink}</span>
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {stores.map((s) => {
              const active =
                s.zone_id.toUpperCase() === selectedZoneId.toUpperCase();
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSelectZone(s.zone_id)}
                  className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--copper-soft)]"
                  }`}
                >
                  {s.name}
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

export default function MapPage() {
  return (
    <Suspense
      fallback={
        <div className="h-96 animate-pulse rounded-3xl border border-[var(--border)] bg-[var(--surface)]" />
      }
    >
      <MapPageContent />
    </Suspense>
  );
}

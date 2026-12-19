"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Box,
  Clock,
  Map as MapIcon,
  Navigation,
  Phone,
  Send,
  Tag,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { MallMap3D } from "@/components/MallMap3D";
import { getStores, type Store } from "@/lib/api";
import { getFloorLayout } from "@/lib/floorMapData";
import { pickText } from "@/lib/i18n";

function Map3DContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang, t } = useLanguage();
  const ru = lang === "ru";

  const paramFloor = Number(searchParams.get("floor") || "0");
  const initialFloor = [0, 1, 2, 3].includes(paramFloor) ? paramFloor : 0;
  const queryStore = (searchParams.get("store") || "").toUpperCase();
  const queryFrom = searchParams.get("from") || "";

  const [stores, setStores] = useState<Store[]>([]);
  const [activeFloor, setActiveFloor] = useState<number>(initialFloor);
  const [selectedZoneId, setSelectedZoneId] = useState<string>(queryStore || "A-01");
  const [startNodeId, setStartNodeId] = useState<string>(queryFrom);
  const [showRoute, setShowRoute] = useState<boolean>(Boolean(queryStore || queryFrom));
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(() => {
    setLoading(true);
    getStores()
      .then((data) => {
        setStores(data);
        if (queryStore) setSelectedZoneId(queryStore);
      })
      .finally(() => setLoading(false));
  }, [queryStore]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSelectFloor = (fl: number) => {
    setActiveFloor(fl);
    if (fl > 0) {
      const first = getFloorLayout(fl).zones[0].zoneId;
      setSelectedZoneId(first);
      router.replace(`/map-3d?floor=${fl}&store=${encodeURIComponent(first)}`, {
        scroll: false,
      });
    } else {
      router.replace("/map-3d", { scroll: false });
    }
  };

  const handleSelectStore = (floorNum: number, zoneId: string) => {
    setSelectedZoneId(zoneId);
    router.replace(`/map-3d?floor=${activeFloor}&store=${encodeURIComponent(zoneId)}`, {
      scroll: false,
    });
    if (activeFloor !== 0 && activeFloor !== floorNum) {
      setActiveFloor(floorNum);
    }
  };

  const selectedStore = useMemo(
    () =>
      stores.find((s) => s.zone_id.toUpperCase() === selectedZoneId.toUpperCase()) ||
      null,
    [stores, selectedZoneId]
  );

  const startOptions = useMemo(() => {
    const fl = selectedStore?.floor.number || 1;
    if (fl === 1) {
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
  }, [selectedStore, t]);

  const tgUrl = selectedStore?.telegram_handle
    ? `https://t.me/${selectedStore.telegram_handle.replace(/^@/, "")}`
    : "";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--copper-tint)] px-3 py-1 text-xs font-semibold text-[var(--copper)]">
            <Box className="h-3.5 w-3.5" strokeWidth={1.8} />
            {ru ? "3D Визуализация · Beta" : "3D ko'rinish · Beta"}
          </span>
          <h1 className="mt-2 font-display text-4xl font-medium text-[var(--ink)] sm:text-5xl">
            {ru ? "3D карта здания" : "3D bino xaritasi"}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--ink-muted)]">
            {ru
              ? "Вращайте здание на 360°, переключайте этажи и нажимайте на любой магазин для маршрута."
              : "Binoni 360° aylantiring, qavatlarni ajratib ko'ring va istalgan do'konni bosib yo'lini toping."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 2D / 3D Switch */}
          <Link
            href={
              selectedStore
                ? `/map?floor=${selectedStore.floor.number}&store=${encodeURIComponent(
                    selectedStore.zone_id
                  )}`
                : "/map"
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--copper-soft)] sm:text-sm"
          >
            <MapIcon className="h-4 w-4 text-[var(--copper)]" strokeWidth={1.8} />
            <span>{ru ? "2D карта" : "2D xarita"}</span>
          </Link>

          {/* Floor Mode Tabs */}
          <div className="inline-flex flex-wrap rounded-full border border-[var(--border)] bg-[var(--surface)] p-1">
            {[
              { id: 0, uz: "3 qavat", ru: "Все 3" },
              { id: 1, uz: "1-qavat", ru: "1-й" },
              { id: 2, uz: "2-qavat", ru: "2-й" },
              { id: 3, uz: "3-qavat", ru: "3-й" },
            ].map((tab) => {
              const active = activeFloor === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectFloor(tab.id)}
                  className={`cursor-pointer whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                    active
                      ? "bg-[var(--ink)] text-white"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {ru ? tab.ru : tab.uz}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3D Viewport + Side Panel */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-8">
          <MallMap3D
            stores={stores}
            activeFloor={activeFloor}
            selectedZoneId={selectedZoneId}
            showRoute={showRoute}
            startNodeId={startNodeId || undefined}
            onSelectStore={handleSelectStore}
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
                <Clock className="h-4 w-4 shrink-0 text-[var(--copper)]" strokeWidth={1.8} />
                <span>{selectedStore.working_hours}</span>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                  {t.startPointLabel}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {startOptions.map((opt) => (
                    <button
                      key={opt.id || "auto"}
                      type="button"
                      onClick={() => {
                        setStartNodeId(opt.id);
                        setShowRoute(true);
                      }}
                      className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs font-medium ${
                        startNodeId === opt.id
                          ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowRoute((v) => !v)}
                className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition-colors ${
                  showRoute
                    ? "border border-[var(--ink)] bg-[var(--surface)] text-[var(--ink)]"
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
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--ink)]"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    {t.phone}
                  </a>
                )}
                {tgUrl && (
                  <a
                    href={tgUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--ink)]"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {t.telegram}
                  </a>
                )}
              </div>

              <Link
                href={`/stores/${selectedStore.slug}`}
                className="inline-flex w-full items-center justify-center gap-1.5 border-t border-[var(--border)] pt-3.5 text-sm font-semibold text-[var(--copper)] hover:underline"
              >
                <span>{t.storeDetails}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <p className="text-sm text-[var(--ink-muted)]">{t.mapHintSelect}</p>
          )}
        </aside>
      </div>

      {/* Blender .glb info strip for next milestone */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-4 text-xs leading-relaxed text-[var(--ink-muted)]">
        <b className="text-[var(--ink)]">Blender .glb:</b>{" "}
        {ru
          ? "Сейчас отображается интерактивный 3-этажный каркас с лифтами, эскалаторами и 3D-маршрутом. На следующем шаге в каждый магазин можно подключить детальные Blender-модели (.glb) из папки frontend/public/models/."
          : "Hozir liftlar, eskalatorlar va 3D marshrutga ega interaktiv 3 qavatli bino ko'rsatilmoqda. Keyingi qadamda Blender da tayyorlangan individual do'kon (.glb) modellarini frontend/public/models/ orqali ulashimiz mumkin."}
      </section>
    </div>
  );
}

export default function Map3DPage() {
  return (
    <Suspense
      fallback={
        <div className="h-96 animate-pulse rounded-3xl border border-[var(--border)] bg-[var(--surface)]" />
      }
    >
      <Map3DContent />
    </Suspense>
  );
}

"use client";

import { useMemo, useRef, useState } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import type { Store } from "@/lib/api";
import {
  MAP_VIEWBOX,
  findNearestShortestPath,
  getFloorLayout,
  pathDistanceMeters,
  pathToSvgPoints,
} from "@/lib/floorMapData";
import { useLanguage } from "./LanguageProvider";

interface FloorMapSvgProps {
  floorNumber: number;
  stores: Store[];
  selectedZoneId: string;
  showRoute: boolean;
  startNodeId?: string;
  onSelectZone: (zoneId: string) => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 2.4;

export function FloorMapSvg({
  floorNumber,
  stores,
  selectedZoneId,
  showRoute,
  startNodeId,
  onSelectZone,
}: FloorMapSvgProps) {
  const { t } = useLanguage();
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  const layout = useMemo(() => getFloorLayout(floorNumber), [floorNumber]);

  const storeByZone = useMemo(() => {
    const map = new Map<string, Store>();
    for (const s of stores) {
      map.set(s.zone_id.toUpperCase(), s);
    }
    return map;
  }, [stores]);

  const selectedZone = useMemo(
    () =>
      layout.zones.find(
        (z) => z.zoneId.toUpperCase() === selectedZoneId.toUpperCase()
      ) || null,
    [layout, selectedZoneId]
  );

  const routePath = useMemo(() => {
    if (!showRoute || !selectedZone) return [];
    return findNearestShortestPath(layout, selectedZone.doorNodeId, startNodeId);
  }, [layout, showRoute, selectedZone, startNodeId]);

  const distanceMeters = useMemo(
    () => (routePath.length > 1 ? pathDistanceMeters(routePath) : 0),
    [routePath]
  );

  const actualStartId = routePath[0]?.id || "";
  const startBadgeName =
    actualStartId === "entrance"
      ? t.entranceLabel
      : actualStartId === "lift-w"
      ? `${t.liftLabel} 1`
      : actualStartId === "lift-e"
      ? `${t.liftLabel} 2`
      : actualStartId === "escalator"
      ? t.escalatorLabel
      : "";

  const distanceLabel = startBadgeName
    ? t.routeFromPoint(startBadgeName, distanceMeters)
    : layout.startKind === "entrance"
    ? t.routeDistance(distanceMeters)
    : t.routeFromLift(distanceMeters);

  const clampZoom = (next: number) => {
    const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(next.toFixed(2))));
    setZoom(clamped);
    if (clamped === 1) {
      setPan({ x: 0, y: 0 });
    }
  };

  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPan({
      x: dragRef.current.origX + dx,
      y: dragRef.current.origY + dy,
    });
  };

  const stopDrag = () => {
    dragRef.current.active = false;
  };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)]">
      {/* Top-left route distance badge inside frame */}
      {showRoute && distanceMeters > 0 && (
        <div className="pointer-events-none absolute left-3 top-3 z-10 rounded-full border border-[var(--border)] bg-[var(--surface)]/95 px-3 py-1 text-xs font-semibold text-[var(--ink)] shadow-sm">
          {distanceLabel}
        </div>
      )}

      {/* Zoomable SVG Viewport */}
      <div
        className={`relative select-none touch-none ${
          zoom > 1 ? "cursor-grab active:cursor-grabbing" : ""
        }`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={stopDrag}
        onPointerLeave={stopDrag}
      >
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "center center",
            transition: dragRef.current.active ? "none" : "transform 160ms ease-out",
          }}
        >
          <svg
            viewBox={`0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`}
            className="block h-auto w-full"
            role="img"
            aria-label={`${floorNumber}-${t.floorSuffix} ${t.mapStageTitle}`}
          >
            {/* Outer building floorplate */}
            <rect
              x="20"
              y="18"
              width="920"
              height="604"
              rx="30"
              fill="#F7F2F0"
              stroke="#E2D6D0"
              strokeWidth="2"
            />

            {/* Main wide promenade corridor */}
            <rect
              x="212"
              y="166"
              width="536"
              height="298"
              rx="28"
              fill="#EFE7E3"
              fillOpacity="0.65"
            />

            {/* Open sunlit Central Atrium (EMPTY — no lifts or WC inside!) */}
            <rect
              x="312"
              y="222"
              width="336"
              height="156"
              rx="78"
              fill="#FFFFFF"
              stroke="#D5C6BF"
              strokeWidth="1.5"
              strokeDasharray="6 6"
            />
            {/* Subtle skylight grid hint lines inside atrium */}
            <line x1="480" y1="226" x2="480" y2="374" stroke="#EFE7E3" strokeWidth="1" />
            <line x1="322" y1="300" x2="638" y2="300" stroke="#EFE7E3" strokeWidth="1" />
            <text
              x="480"
              y="296"
              textAnchor="middle"
              fontSize="14"
              fontWeight="600"
              letterSpacing="4"
              fill="#575D68"
            >
              {t.atriumLabel}
            </text>
            <text
              x="480"
              y="316"
              textAnchor="middle"
              fontSize="11"
              fill="#7A808B"
            >
              {t.atriumSub}
            </text>

            {/* Realistic Landmarks (Lift 1 West, Lift 2 East, Escalator at Atrium Edge, WC in niches, Entrance) */}
            {layout.landmarks.map((lm) => {
              const isStart =
                (layout.startKind === "entrance" && lm.kind === "entrance") ||
                (layout.startKind === "lift" &&
                  (lm.kind === "lift" || lm.kind === "escalator"));

              const fill =
                lm.kind === "wc"
                  ? "#FFFFFF"
                  : isStart
                  ? "#1A212F"
                  : "#EDE3DD";
              const stroke =
                lm.kind === "wc"
                  ? "#C9B9B0"
                  : isStart
                  ? "#1A212F"
                  : "#C9B9B0";
              const textFill = isStart && lm.kind !== "wc" ? "#FFFFFF" : "#3E4450";

              const labelText =
                lm.kind === "wc"
                  ? t.wcLabel
                  : lm.kind === "entrance"
                  ? t.entranceLabel
                  : lm.kind === "escalator"
                  ? t.escalatorLabel
                  : lm.label;

              return (
                <g key={lm.id} transform={`translate(${lm.x}, ${lm.y})`}>
                  <rect
                    x="0"
                    y="0"
                    width={lm.w}
                    height={lm.h}
                    rx={lm.h / 2}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth="1.2"
                  />
                  <text
                    x={lm.w / 2}
                    y={lm.h / 2 + 4}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="600"
                    fill={textFill}
                  >
                    {labelText}
                  </text>
                </g>
              );
            })}

            {/* Store Zones */}
            {layout.zones.map((zone) => {
              const store = storeByZone.get(zone.zoneId.toUpperCase());
              const isSelected =
                selectedZoneId.toUpperCase() === zone.zoneId.toUpperCase();
              const hasPromo = (store?.active_promo_count || 0) > 0;
              const cx = zone.x + zone.w / 2;
              const cy = zone.y + zone.h / 2;
              const maxLen = zone.w >= 190 ? 18 : 14;
              const shortName = store
                ? store.name.length > maxLen
                  ? `${store.name.slice(0, maxLen - 1)}…`
                  : store.name
                : zone.zoneId;

              return (
                <g
                  key={zone.zoneId}
                  role="button"
                  tabIndex={0}
                  aria-label={`${zone.zoneId} ${store?.name || ""}`}
                  aria-pressed={isSelected}
                  onClick={() => onSelectZone(zone.zoneId)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectZone(zone.zoneId);
                    }
                  }}
                  className="cursor-pointer outline-none"
                >
                  <rect
                    x={zone.x}
                    y={zone.y}
                    width={zone.w}
                    height={zone.h}
                    rx="14"
                    fill={isSelected ? "#95594A" : "#FFFFFF"}
                    stroke={isSelected ? "#7D483B" : "#D5C6BF"}
                    strokeWidth={isSelected ? "2.5" : "1.5"}
                  />

                  {hasPromo && (
                    <circle
                      cx={zone.x + zone.w - 14}
                      cy={zone.y + 14}
                      r="5.5"
                      fill={isSelected ? "#FFFFFF" : "#95594A"}
                    />
                  )}

                  <text
                    x={cx}
                    y={cy - 6}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="600"
                    letterSpacing="0.8"
                    fill={isSelected ? "#F7F2F0" : "#575D68"}
                  >
                    {zone.zoneId}
                  </text>

                  <text
                    x={cx}
                    y={cy + 14}
                    textAnchor="middle"
                    fontSize="13.5"
                    fontWeight="600"
                    fill={isSelected ? "#FFFFFF" : "#1A212F"}
                  >
                    {shortName}
                  </text>
                </g>
              );
            })}

            {/* Dijkstra Shortest Path Line */}
            {showRoute && routePath.length > 1 && (
              <g pointerEvents="none">
                <polyline
                  points={pathToSvgPoints(routePath)}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points={pathToSvgPoints(routePath)}
                  fill="none"
                  stroke="#1A212F"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="2 9"
                />
                <circle
                  cx={routePath[0].x}
                  cy={routePath[0].y}
                  r="6"
                  fill="#FFFFFF"
                  stroke="#1A212F"
                  strokeWidth="3"
                />
              </g>
            )}

            {/* Red Pin on selected store entrance */}
            {selectedZone && (
              <g
                pointerEvents="none"
                transform={`translate(${selectedZone.pinX}, ${selectedZone.pinY})`}
              >
                <ellipse cx="0" cy="1" rx="6" ry="2.5" fill="#000000" fillOpacity="0.22" />
                <path
                  d="M0 0 C-3.5 -7.5 -10 -12 -10 -19 A10 10 0 0 1 10 -19 C10 -12 3.5 -7.5 0 0 Z"
                  fill="#D92D20"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <circle cx="0" cy="-19" r="3.8" fill="#FFFFFF" />
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* Zoom Controls — neatly docked INSIDE the bottom-right corner of the map frame */}
      <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)]/95 p-1 shadow-sm backdrop-blur-sm">
        <button
          type="button"
          onClick={() => clampZoom(zoom - 0.3)}
          disabled={zoom <= MIN_ZOOM}
          aria-label={t.zoomOut}
          title={t.zoomOut}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[var(--ink)] transition-colors hover:bg-[var(--bg)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Minus className="h-4 w-4" strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={handleReset}
          disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
          aria-label={t.zoomReset}
          title={t.zoomReset}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg)] hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={() => clampZoom(zoom + 0.3)}
          disabled={zoom >= MAX_ZOOM}
          aria-label={t.zoomIn}
          title={t.zoomIn}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[var(--ink)] transition-colors hover:bg-[var(--bg)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="h-4 w-4" strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}

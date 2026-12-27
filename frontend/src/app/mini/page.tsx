"use client";

import Link from "next/link";
import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";
import { Calendar, MapPin, ShoppingBag, Store as StoreIcon, Tag } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import {
  API_BASE_URL,
  getEvents,
  getProducts,
  getPromotions,
  getStores,
  type EventItem,
  type ProductCatalogItem,
  type Promotion,
  type Store,
} from "@/lib/api";
import { formatShortDate, pickText } from "@/lib/i18n";
import { getCategoryImage, getProductFallbackImage, HERO_IMAGE, toTieredImage } from "@/lib/media";

type MiniTab = "stores" | "products" | "promos" | "events";

function extractTelegramInitData(): string {
  if (typeof window === "undefined") return "";
  const tgWin = window as unknown as {
    Telegram?: { WebApp?: { initData?: string; ready?: () => void } };
  };
  const webApp = tgWin.Telegram?.WebApp;
  webApp?.ready?.();
  if (webApp?.initData) return webApp.initData;
  // Fallback: Telegram injects #tgWebAppData=... into location.hash even before SDK loads
  const hash = window.location.hash.replace(/^#/, "");
  if (hash) {
    const raw = new URLSearchParams(hash).get("tgWebAppData");
    if (raw) return raw;
  }
  return "";
}

/**
 * Mobile-first Telegram Mini App shell (/mini).
 * Ready to attach as a Telegram Bot WebApp button once deployed on HTTPS.
 */
export default function TelegramMiniAppPage() {
  const { lang, t } = useLanguage();
  const ru = lang === "ru";
  const [tab, setTab] = useState<MiniTab>("stores");
  const [stores, setStores] = useState<Store[]>([]);
  const [products, setProducts] = useState<ProductCatalogItem[]>([]);
  const [promos, setPromos] = useState<Promotion[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [tgUserName, setTgUserName] = useState<string | null>(null);
  const verifiedOnceRef = useRef(false);

  const verifyTelegramInitData = useCallback(() => {
    if (verifiedOnceRef.current) return;
    const initData = extractTelegramInitData();
    if (!initData) return;
    verifiedOnceRef.current = true;
    fetch(`${API_BASE_URL}/api/auth/telegram/webapp-verify/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ init_data: initData }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.verified && data?.telegram_user?.first_name) {
          setTgUserName(data.telegram_user.first_name);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    getStores().then(setStores).catch(() => {});
    getProducts().then((p) => setProducts(p.slice(0, 12))).catch(() => {});
    getPromotions().then(setPromos).catch(() => {});
    getEvents().then(setEvents).catch(() => {});
    verifyTelegramInitData();
  }, [verifyTelegramInitData]);

  const tabs: Array<{ key: MiniTab; label: string; icon: typeof StoreIcon }> = [
    { key: "stores", label: ru ? "Магазины" : "Do'konlar", icon: StoreIcon },
    { key: "products", label: ru ? "Товары" : "Mahsulot", icon: ShoppingBag },
    { key: "promos", label: ru ? "Акции" : "Aksiyalar", icon: Tag },
    { key: "events", label: ru ? "События" : "Tadbirlar", icon: Calendar },
  ];

  return (
    <div className="mx-auto max-w-md space-y-4 pb-6">
      <Script
        src="https://telegram.org/js/telegram-web-app.js"
        strategy="afterInteractive"
        onLoad={verifyTelegramInitData}
      />
      {/* Compact Mini App Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-[#1A212F] p-5 text-white">
        <img
          src={HERO_IMAGE}
          alt="Poytaxt"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="relative z-10 flex items-end justify-between gap-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/80">
              POYTAXT MINI APP{tgUserName ? ` · ✓ ${tgUserName}` : ""}
            </p>
            <h1 className="mt-1 font-display text-3xl font-medium">
              {ru ? "Всё рядом" : "Hammasi bir joyda"}
            </h1>
          </div>
          <Link
            href="/map-3d"
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--copper)] px-3.5 py-1.5 text-xs font-semibold text-white"
          >
            <MapPin className="h-3.5 w-3.5" />
            3D
          </Link>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition-colors ${
              tab === key
                ? "bg-[var(--ink)] text-white"
                : "text-[var(--ink-muted)] hover:bg-[var(--bg)]"
            }`}
          >
            <Icon className="h-4 w-4" strokeWidth={1.8} />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      {tab === "stores" && (
        <div className="space-y-2.5">
          {stores.slice(0, 10).map((s) => (
            <Link
              key={s.id}
              href={`/stores/${s.slug}`}
              className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2.5"
            >
              <img
                src={s.cover_url || getCategoryImage(s.category.slug)}
                alt={s.name}
                className="h-14 w-16 shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[var(--ink)]">{s.name}</p>
                <p className="truncate text-xs text-[var(--ink-muted)]">
                  {pickText(lang, s.category.name_uz, s.category.name_ru)} · {s.floor.number}-{t.floorSuffix}
                </p>
              </div>
              {s.active_promo_count > 0 && (
                <span className="shrink-0 rounded-full bg-[var(--copper-tint)] px-2 py-0.5 text-[10px] font-semibold text-[var(--copper)]">
                  {t.promoBadge}
                </span>
              )}
            </Link>
          ))}
        </div>
      )}

      {tab === "products" && (
        <div className="grid grid-cols-2 gap-2.5">
          {products.map((p) => (
            <Link
              key={p.id}
              href={`/products/${p.id}`}
              className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
            >
              <img
                src={
                  p.images && p.images[0]?.startsWith("/images/")
                    ? toTieredImage(p.images[0], "thumb")
                    : getProductFallbackImage(p.name_uz, p.store.category_slug, "thumb")
                }
                alt={pickText(lang, p.name_uz, p.name_ru)}
                className="h-24 w-full object-cover"
              />
              <div className="p-2.5">
                <p className="line-clamp-1 text-xs font-semibold text-[var(--ink)]">
                  {pickText(lang, p.name_uz, p.name_ru)}
                </p>
                <p className="mt-1 text-xs font-semibold tabular-nums text-[var(--copper)]">
                  {p.price_uzs.toLocaleString("ru-RU")} {ru ? "сум" : "so'm"}
                </p>
                <p className="mt-0.5 truncate text-[10px] text-[var(--ink-muted)]">{p.store.name}</p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {tab === "promos" && (
        <div className="space-y-2.5">
          {promos.map((p) => (
            <Link
              key={p.id}
              href={`/stores/${p.store.slug}`}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5"
            >
              <div className="min-w-0">
                <span className="inline-block rounded-full bg-[var(--copper)] px-2 py-0.5 text-[10px] font-semibold text-white">
                  {p.discount_label || t.promoBadge}
                </span>
                <p className="mt-1.5 text-sm font-semibold text-[var(--ink)]">
                  {pickText(lang, p.title_uz, p.title_ru)}
                </p>
                <p className="text-xs text-[var(--ink-muted)]">
                  {p.store.name} · {formatShortDate(p.ends_at, lang)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {tab === "events" && (
        <div className="space-y-2.5">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
            >
              <img
                src={ev.image_url || HERO_IMAGE}
                alt={pickText(lang, ev.title_uz, ev.title_ru)}
                className="h-28 w-full object-cover"
              />
              <div className="p-3">
                <p className="text-sm font-semibold text-[var(--ink)]">
                  {pickText(lang, ev.title_uz, ev.title_ru)}
                </p>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  {formatShortDate(ev.starts_at, lang)} · {pickText(lang, ev.location_uz, ev.location_ru)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

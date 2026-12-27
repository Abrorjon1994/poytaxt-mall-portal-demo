"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CheckCircle2, Clock, MapPin, Package, Search } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { trackOrder, type OrderView } from "@/lib/api";

const STEPS: Array<{ key: OrderView["status"]; uz: string; ru: string }> = [
  { key: "new", uz: "Yangi", ru: "Новый" },
  { key: "confirmed", uz: "Tasdiqlandi", ru: "Подтверждён" },
  { key: "ready", uz: "Olib ketishga tayyor", ru: "Готов к выдаче" },
  { key: "completed", uz: "Topshirildi", ru: "Выдан" },
];

function TrackContent() {
  const params = useSearchParams();
  const { lang, t } = useLanguage();
  const ru = lang === "ru";

  const [code, setCode] = useState(params.get("code") || "");
  const [order, setOrder] = useState<OrderView | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const lookup = async (target: string) => {
    const clean = target.trim();
    if (!clean) return;
    setLoading(true);
    setError("");
    try {
      const data = await trackOrder(clean);
      setOrder(data);
    } catch {
      setOrder(null);
      setError(
        ru
          ? "Заказ с таким кодом не найден."
          : "Bunday kodli buyurtma topilmadi."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initial = params.get("code");
    if (initial) void lookup(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const activeIdx = order
    ? STEPS.findIndex((s) => s.key === order.status)
    : -1;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-4xl font-medium text-[var(--ink)] sm:text-5xl">
          {ru ? "Отслеживание заказа" : "Buyurtmani kuzatish"}
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          {ru
            ? "Введите код заказа (например: ORD-1001) — этот же код работает и в Telegram боте."
            : "Buyurtma kodini kiriting (masalan: ORD-1001) — shu kod Telegram botda ham ishlaydi."}
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void lookup(code);
        }}
        className="flex gap-2.5"
      >
        <label className="flex flex-1 items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 focus-within:border-[var(--copper)]">
          <Search className="h-4 w-4 text-[var(--ink-muted)]" />
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="ORD-1001"
            className="min-w-0 flex-1 bg-transparent text-sm font-medium uppercase focus:outline-none"
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="cursor-pointer rounded-2xl bg-[var(--ink)] px-6 py-3 text-sm font-semibold text-white hover:bg-[var(--copper)] disabled:opacity-60"
        >
          {loading ? "..." : ru ? "Проверить" : "Tekshirish"}
        </button>
      </form>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {order && (
        <article className="space-y-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-[var(--ink-muted)]">
                {order.store.name} · {order.store.floor_number}-{t.floorSuffix}
              </p>
              <h2 className="mt-0.5 text-2xl font-bold tabular-nums text-[var(--ink)]">
                #{order.code}
              </h2>
            </div>
            <Link
              href={`/map?floor=${order.store.floor_number}&store=${encodeURIComponent(order.store.zone_id)}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--copper-tint)] px-3.5 py-1.5 text-xs font-semibold text-[var(--copper)]"
            >
              <MapPin className="h-3.5 w-3.5" />
              {ru ? "На карте" : "Xaritada ko'rish"}
            </Link>
          </div>

          {/* Progress Steps */}
          {order.status === "cancelled" || order.status === "expired" ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <p className="font-semibold">
                {order.status === "cancelled"
                  ? ru
                    ? "Заказ отменён"
                    : "Buyurtma bekor qilingan"
                  : ru
                  ? "Срок брони истёк"
                  : "Bron muddati tugagan"}
              </p>
              {order.reject_reason && <p className="mt-1 text-xs">{order.reject_reason}</p>}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {STEPS.map((st, idx) => {
                const done = idx <= activeIdx;
                return (
                  <div
                    key={st.key}
                    className={`rounded-2xl border p-3 text-center ${
                      done
                        ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)]"
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="mx-auto h-4 w-4 text-emerald-600" />
                    ) : idx === 0 ? (
                      <Clock className="mx-auto h-4 w-4" />
                    ) : (
                      <Package className="mx-auto h-4 w-4" />
                    )}
                    <p className="mt-1.5 text-xs font-semibold">{ru ? st.ru : st.uz}</p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Items */}
          <div className="space-y-1.5 border-t border-[var(--border)] pt-4 text-sm">
            {order.items.map((it) => (
              <div key={it.id} className="flex justify-between gap-2 text-[var(--ink-muted)]">
                <span>
                  {ru ? it.product_name_ru : it.product_name_uz}
                  {it.variant_label_uz
                    ? ` (${ru ? it.variant_label_ru || it.variant_label_uz : it.variant_label_uz})`
                    : ""}{" "}
                  × {it.quantity}
                </span>
                <span className="tabular-nums font-medium text-[var(--ink)]">
                  {it.line_total_uzs.toLocaleString("ru-RU")} {ru ? "сум" : "so'm"}
                </span>
              </div>
            ))}
            <div className="flex justify-between border-t border-[var(--border)] pt-2 text-base font-bold text-[var(--ink)]">
              <span>{ru ? "Итого" : "Jami"}</span>
              <span className="tabular-nums text-[var(--copper)]">
                {order.total_uzs.toLocaleString("ru-RU")} {ru ? "сум" : "so'm"}
              </span>
            </div>
            <p className="pt-1 text-xs font-medium text-[var(--ink-muted)]">
              {ru ? "Оплата:" : "To'lov:"}{" "}
              <span className="font-semibold text-[var(--ink)]">
                {order.payment_status === "paid_demo"
                  ? ru
                    ? "Оплачено (Demo)"
                    : "To'landi (Demo)"
                  : order.payment_status === "refunded_demo"
                  ? ru
                    ? "Возврат выполнен (Demo)"
                    : "Pul qaytarildi (Demo)"
                  : ru
                  ? "Оплата при получении"
                  : "Joyida to'lash"}
              </span>
            </p>
          </div>
        </article>
      )}
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-[var(--surface)]" />}>
      <TrackContent />
    </Suspense>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Check, PackageCheck, X } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { PanelShell } from "@/components/PanelShell";
import type { OrderView } from "@/lib/api";
import { getPanelOrders, updatePanelOrderStatus, type PanelUser } from "@/lib/panelApi";

const STATUS_BADGE: Record<OrderView["status"], { uz: string; ru: string; cls: string }> = {
  new: { uz: "Yangi", ru: "Новый", cls: "bg-amber-100 text-amber-800" },
  confirmed: { uz: "Tasdiqlandi", ru: "Подтверждён", cls: "bg-blue-100 text-blue-800" },
  ready: { uz: "Tayyor", ru: "Готов", cls: "bg-indigo-100 text-indigo-800" },
  completed: { uz: "Topshirildi", ru: "Выдан", cls: "bg-emerald-100 text-emerald-800" },
  cancelled: { uz: "Rad etildi", ru: "Отменён", cls: "bg-rose-100 text-rose-800" },
  expired: { uz: "Muddati o'tdi", ru: "Истёк", cls: "bg-slate-200 text-slate-700" },
};

function OrdersBody({ user }: { user: PanelUser }) {
  const { lang } = useLanguage();
  const ru = lang === "ru";
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = (st = filter) => {
    setLoading(true);
    getPanelOrders(st)
      .then(setOrders)
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const setStatus = async (id: number, status: OrderView["status"], reason = "") => {
    setBusyId(id);
    try {
      await updatePanelOrderStatus(id, status, reason);
      load(filter);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-medium text-[var(--ink)] sm:text-4xl">
            {ru ? `Заказы и брони (${orders.length})` : `Buyurtmalar va bronlar (${orders.length})`}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            {user.role === "tenant"
              ? ru
                ? "Заказы, поступившие только в ваш магазин."
                : "Faqat o'z do'koningizga tushgan bron va buyurtmalar."
              : ru
              ? "Все заказы и брони по торговому центру."
              : "Savdo majmuasi bo'yicha barcha bron va buyurtmalar."}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { k: "", uz: "Barchasi", ru: "Все" },
            { k: "new", uz: "Yangi", ru: "Новые" },
            { k: "confirmed", uz: "Tasdiqlandi", ru: "Подтвержд." },
            { k: "ready", uz: "Tayyor", ru: "Готовы" },
            { k: "completed", uz: "Topshirildi", ru: "Выданы" },
          ].map((tab) => (
            <button
              key={tab.k || "all"}
              type="button"
              onClick={() => setFilter(tab.k)}
              className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                filter === tab.k
                  ? "bg-[var(--ink)] text-white"
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)]"
              }`}
            >
              {ru ? tab.ru : tab.uz}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-3xl border border-[var(--border)] bg-[var(--surface)]" />
      ) : orders.length === 0 ? (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--ink-muted)]">
          {ru ? "Заказов пока нет." : "Hozircha buyurtmalar yo'q."}
        </div>
      ) : (
        <div className="space-y-3.5">
          {orders.map((ord) => {
            const badge = STATUS_BADGE[ord.status] ?? STATUS_BADGE.new;
            const disabled = busyId === ord.id;
            return (
              <article
                key={ord.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold tabular-nums text-[var(--ink)]">
                        #{ord.code}
                      </span>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}>
                        {ru ? badge.ru : badge.uz}
                      </span>
                      <span className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                        {ord.store.name}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-[var(--ink)]">
                      <strong>{ord.customer_name}</strong> ·{" "}
                      <span className="tabular-nums">{ord.customer_phone}</span>
                    </p>
                    <p className="text-xs text-[var(--ink-muted)]">
                      {ord.fulfillment_type === "delivery"
                        ? `${ru ? "Доставка" : "Yetkazib berish"}: ${ord.delivery_address}`
                        : ru
                        ? "Самовывоз (бронь 24ч)"
                        : "Do'kondan olib ketish (24 soat bron)"}
                      {ord.note ? ` · «${ord.note}»` : ""}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-bold tabular-nums text-[var(--copper)]">
                      {ord.total_uzs.toLocaleString("ru-RU")} {ru ? "сум" : "so'm"}
                    </p>
                    <p className="text-[11px] text-[var(--ink-muted)]">
                      {ord.payment_status === "paid_demo"
                        ? ru
                          ? "Оплачено (Demo)"
                          : "To'landi (Demo)"
                        : ord.payment_status === "refunded_demo"
                        ? ru
                          ? "Возврат выполнен (Demo)"
                          : "Pul qaytarildi (Demo)"
                        : ru
                        ? "Оплата при получении"
                        : "Joyida to'lash"}
                    </p>
                  </div>
                </div>

                <div className="mt-3 space-y-1 border-t border-[var(--border)] pt-3 text-xs text-[var(--ink-muted)]">
                  {ord.items.map((it) => (
                    <div key={it.id} className="flex justify-between">
                      <span>
                        {ru ? it.product_name_ru : it.product_name_uz}
                        {it.variant_label_uz
                          ? ` (${ru ? it.variant_label_ru || it.variant_label_uz : it.variant_label_uz})`
                          : ""}{" "}
                        × {it.quantity}
                      </span>
                      <span className="tabular-nums font-medium text-[var(--ink)]">
                        {it.line_total_uzs.toLocaleString("ru-RU")}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Action buttons */}
                <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border)] pt-3">
                  {ord.status === "new" && (
                    <>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => void setStatus(ord.id, "confirmed")}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" />
                        {ru ? "Подтвердить" : "Tasdiqlash"}
                      </button>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() =>
                          void setStatus(
                            ord.id,
                            "cancelled",
                            ord.payment_status === "paid_demo"
                              ? ru
                                ? "Товар закончился — возврат средств (Demo)"
                                : "Tovar tugagan — pul qaytarildi (Demo)"
                              : ru
                              ? "Товар закончился"
                              : "Tovar tugagan"
                          )
                        }
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" />
                        {ord.payment_status === "paid_demo"
                          ? ru
                            ? "Отклонить и вернуть (Demo)"
                            : "Rad etish va pul qaytarish (Demo)"
                          : ru
                          ? "Отклонить"
                          : "Rad etish"}
                      </button>
                    </>
                  )}
                  {ord.status === "confirmed" && (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => void setStatus(ord.id, "ready")}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--ink)] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                    >
                      <PackageCheck className="h-3.5 w-3.5" />
                      {ru ? "Готов к выдаче" : "Olib ketishga tayyor"}
                    </button>
                  )}
                  {ord.status === "ready" && (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => void setStatus(ord.id, "completed")}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" />
                      {ru ? "Выдан клиенту" : "Topshirildi"}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function PanelOrdersPage() {
  return <PanelShell>{(user) => <OrdersBody user={user} />}</PanelShell>;
}

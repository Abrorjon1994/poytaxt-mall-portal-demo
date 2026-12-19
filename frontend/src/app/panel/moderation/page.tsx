"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { PanelShell } from "@/components/PanelShell";
import {
  getAuditLogs,
  getModerationRequests,
  notifyBadgeRefresh,
  resolveMediaUrl,
  reviewModerationRequest,
  type AuditRow,
  type ModerationRow,
} from "@/lib/panelApi";

function ModerationBody() {
  const { lang } = useLanguage();
  const ru = lang === "ru";

  const [statusFilter, setStatusFilter] = useState<"pending" | "approved" | "rejected">("pending");
  const [items, setItems] = useState<ModerationRow[]>([]);
  const [audits, setAudits] = useState<AuditRow[]>([]);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [reqs, logs] = await Promise.all([
        getModerationRequests(statusFilter),
        getAuditLogs(),
      ]);
      setItems(reqs);
      setAudits(logs.slice(0, 15));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleReview = async (id: number, decision: "approved" | "rejected") => {
    setBusyId(id);
    try {
      await reviewModerationRequest(id, decision, notes[id] || "");
      await load();
      notifyBadgeRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const renderRequestType = (type?: string) => {
    if (type === "promo_request") {
      return ru ? "Новая акция" : "Yangi aksiya";
    }
    if (type === "product_request") {
      return ru ? "Новый товар" : "Yangi mahsulot";
    }
    return ru ? "Обновление магазина" : "Do'kon ma'lumoti";
  };

  const renderSource = (source?: string) => {
    if (source === "telegram_bot") return "Telegram bot";
    return ru ? "Кабинет арендатора" : "Ijarachi kabineti";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-medium text-[var(--ink)]">
            {ru ? "Очередь модерации" : "Moderatsiya navbati"}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            {ru
              ? "Изменения арендаторов появляются на сайте только после подтверждения."
              : "Ijarachi yuborgan o'zgarishlar faqat tasdiqlangandan keyin saytga chiqadi."}
          </p>
        </div>

        <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-1">
          {[
            { id: "pending" as const, uz: "Kutilmoqda", ru: "Ожидают" },
            { id: "approved" as const, uz: "Tasdiqlangan", ru: "Одобренные" },
            { id: "rejected" as const, uz: "Rad etilgan", ru: "Отклонённые" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                statusFilter === tab.id
                  ? "bg-[var(--ink)] text-white"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              {ru ? tab.ru : tab.uz}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-44 animate-pulse rounded-3xl bg-[var(--surface)]" />
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-base text-[var(--ink-muted)]">
          {ru ? "В этом разделе пока нет заявок." : "Bu bo'limda hozircha so'rovlar yo'q."}
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((req) => {
            const p = (req.payload_json || {}) as Record<string, unknown>;
            const reqType = String(p.request_type || "store_update");
            const imgs = Array.isArray(p.product_images) ? (p.product_images as string[]) : [];
            const headline =
              reqType === "promo_request"
                ? String(ru ? p.promo_title_ru || p.promo_title_uz || "" : p.promo_title_uz || p.promo_title_ru || "")
                : reqType === "product_request"
                ? String(ru ? p.product_name_ru || p.product_name_uz || "" : p.product_name_uz || p.product_name_ru || "")
                : String(p.working_hours || p.phone || p.message || "");

            return (
              <article
                key={req.id}
                className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-lg font-semibold text-[var(--ink)]">
                      {req.store_name}
                    </span>
                    <span className="rounded-full bg-[var(--copper-tint)] px-3 py-0.5 text-xs font-semibold text-[var(--copper)]">
                      {renderRequestType(reqType)}
                    </span>
                    <span className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 text-xs text-[var(--ink-muted)]">
                      {req.floor_number}-{ru ? "этаж" : "qavat"} · #{req.id}
                    </span>
                  </div>
                  <span className="text-xs text-[var(--ink-muted)]">
                    {renderSource(String(p.source || ""))} ·{" "}
                    {new Date(req.created_at).toLocaleString()}
                  </span>
                </div>

                {/* Human-readable content (14-16px standard) */}
                <div className="mt-4 space-y-2 rounded-2xl bg-[var(--bg)] p-4">
                  {headline && (
                    <div className="text-base font-semibold text-[var(--ink)]">{headline}</div>
                  )}

                  {reqType === "promo_request" && Boolean(p.promo_discount) && (
                    <div className="text-sm font-semibold text-[var(--copper)]">
                      {ru ? "Скидка" : "Chegirma"}: {String(p.promo_discount)}
                    </div>
                  )}

                  {reqType === "product_request" && p.product_price_uzs !== undefined && (
                    <div className="text-sm font-semibold text-[var(--copper)]">
                      {ru ? "Цена" : "Narxi"}:{" "}
                      {Number(p.product_price_uzs).toLocaleString("ru-RU")}{" "}
                      {ru ? "сум" : "so'm"}
                    </div>
                  )}

                  {Boolean(p.working_hours) && reqType === "store_update" && (
                    <div className="text-sm text-[var(--ink)]">
                      {ru ? "Часы работы" : "Ish vaqti"}: <b>{String(p.working_hours)}</b>
                    </div>
                  )}

                  {Boolean(p.phone) && reqType === "store_update" && (
                    <div className="text-sm text-[var(--ink)]">
                      {ru ? "Телефон" : "Telefon"}: <b>{String(p.phone)}</b>
                    </div>
                  )}

                  {Boolean(p.message) && (
                    <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                      {String(p.message)}
                    </p>
                  )}

                  {imgs.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {imgs.map((url) => (
                        <img
                          key={url}
                          src={resolveMediaUrl(url)}
                          alt="Product"
                          className="h-20 w-20 rounded-xl border border-[var(--border)] object-cover"
                        />
                      ))}
                    </div>
                  )}
                </div>

                {req.status === "pending" ? (
                  <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      value={notes[req.id] || ""}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder={
                        ru ? "Комментарий (необязательно)..." : "Admin izohi (ixtiyoriy)..."
                      }
                      className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--copper)] focus:outline-none"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => void handleReview(req.id, "approved")}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--copper)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--copper-hover)] disabled:opacity-50"
                      >
                        <Check className="h-4 w-4" />
                        {ru ? "Одобрить" : "Tasdiqlash"}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => void handleReview(req.id, "rejected")}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-5 py-2.5 text-sm font-semibold text-[var(--ink)] hover:border-[var(--copper-soft)] disabled:opacity-50"
                      >
                        <X className="h-4 w-4" />
                        {ru ? "Отклонить" : "Rad etish"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 text-sm text-[var(--ink-muted)]">
                    {ru ? "Проверил" : "Tekshiruvchi"}:{" "}
                    <b>{req.reviewed_by_username || "—"}</b>
                    {req.review_note ? ` · ${req.review_note}` : ""}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Audit Log */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="text-base font-semibold text-[var(--ink)]">
          {ru ? "Журнал изменений (Audit log)" : "Oxirgi o'zgarishlar jurnali (Audit log)"}
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs text-[var(--ink-muted)]">
                <th className="py-2.5 pr-3">{ru ? "Время" : "Vaqt"}</th>
                <th className="py-2.5 pr-3">{ru ? "Кто" : "Kim"}</th>
                <th className="py-2.5 pr-3">{ru ? "Действие" : "Harakat"}</th>
                <th className="py-2.5">{ru ? "Детали" : "Tafsilot"}</th>
              </tr>
            </thead>
            <tbody>
              {audits.map((a) => (
                <tr key={a.id} className="border-b border-[var(--border)]/60">
                  <td className="py-2.5 pr-3 text-xs text-[var(--ink-muted)]">
                    {new Date(a.created_at).toLocaleString()}
                  </td>
                  <td className="py-2.5 pr-3 font-medium text-[var(--ink)]">
                    {a.actor_username}
                  </td>
                  <td className="py-2.5 pr-3 font-semibold text-[var(--copper)]">{a.action}</td>
                  <td className="py-2.5 text-xs text-[var(--ink-muted)]">
                    {a.target_model} #{a.target_id}
                    {a.changes_json && typeof a.changes_json.reason === "string" && a.changes_json.reason
                      ? ` — ${a.changes_json.reason}`
                      : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default function PanelModerationPage() {
  return <PanelShell>{() => <ModerationBody />}</PanelShell>;
}

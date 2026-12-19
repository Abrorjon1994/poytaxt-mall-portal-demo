"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { PanelShell } from "@/components/PanelShell";
import {
  getTenantRequests,
  markTenantRequestSeen,
  notifyBadgeRefresh,
  type ModerationRow,
} from "@/lib/panelApi";

function MyRequestsBody() {
  const { lang } = useLanguage();
  const ru = lang === "ru";

  const [requests, setRequests] = useState<ModerationRow[]>([]);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getTenantRequests();
      setRequests(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleOpen = async (req: ModerationRow) => {
    const nextOpen = expandedId === req.id ? null : req.id;
    setExpandedId(nextOpen);
    if (nextOpen !== null && !req.seen_by_tenant && req.status !== "pending") {
      await markTenantRequestSeen(req.id);
      setRequests((prev) =>
        prev.map((item) =>
          item.id === req.id ? { ...item, seen_by_tenant: true } : item
        )
      );
      notifyBadgeRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl font-medium text-[var(--ink)]">
          {ru ? `Мои заявки (${requests.length})` : `So'rovlarim (${requests.length})`}
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          {ru
            ? "Нажмите на заявку с ответом, чтобы прочитать — счётчик уведомлений уменьшится."
            : "Tasdiqlangan yoki rad etilgan so'rovni bosing — o'qilgach bildirishnoma soni bitta-bitta kamayadi."}
        </p>
      </div>

      {loading ? (
        <div className="h-44 animate-pulse rounded-3xl bg-[var(--surface)]" />
      ) : requests.length === 0 ? (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--ink-muted)]">
          {ru ? "Заявок пока нет." : "Hali so'rov yuborilmagan."}
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => {
            const unread = !r.seen_by_tenant && r.status !== "pending";
            const isOpen = expandedId === r.id;
            const title =
              r.payload_json.product_name_uz ||
              r.payload_json.promo_title_uz ||
              r.payload_json.working_hours ||
              r.payload_json.message ||
              `#${r.id}`;

            return (
              <article
                key={r.id}
                className={`overflow-hidden rounded-2xl border bg-[var(--surface)] transition-colors ${
                  unread ? "border-[var(--copper)] shadow-sm" : "border-[var(--border)]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => void handleOpen(r)}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 p-4 text-left hover:bg-[var(--bg)]/60"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {unread && (
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--copper)]"
                        aria-label="Unread"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[var(--ink)]">
                        #{r.id} · {title}
                      </div>
                      <div className="mt-0.5 text-xs text-[var(--ink-muted)]">
                        {new Date(r.created_at).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                        r.status === "approved"
                          ? "bg-emerald-100 text-emerald-800"
                          : r.status === "rejected"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-[var(--copper-tint)] text-[var(--copper)]"
                      }`}
                    >
                      {r.status === "approved"
                        ? ru
                          ? "Одобрено"
                          : "Tasdiqlangan"
                        : r.status === "rejected"
                        ? ru
                          ? "Отклонено"
                          : "Rad etilgan"
                        : ru
                        ? "Ожидает"
                        : "Kutilmoqda"}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-[var(--ink-muted)]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[var(--ink-muted)]" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-[var(--border)] bg-[var(--bg)]/50 px-5 py-4 text-sm space-y-1.5">
                    {r.payload_json.product_description_uz && (
                      <p className="text-[var(--ink)]">
                        {ru ? "Описание" : "Izoh"}: {r.payload_json.product_description_uz}
                      </p>
                    )}
                    {r.payload_json.message && (
                      <p className="text-[var(--ink-muted)]">{r.payload_json.message}</p>
                    )}
                    {r.status !== "pending" && (
                      <p className="pt-1 font-medium text-[var(--ink)]">
                        {ru ? "Ответ администратора" : "Admin javobi"}:{" "}
                        <span className="text-[var(--copper)]">
                          {r.review_note || (ru ? "Без комментария" : "Izohsiz")}
                        </span>
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function PanelMyRequestsPage() {
  return <PanelShell>{() => <MyRequestsBody />}</PanelShell>;
}

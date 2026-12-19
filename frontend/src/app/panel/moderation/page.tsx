"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { PanelShell } from "@/components/PanelShell";
import {
  getAuditLogs,
  getModerationRequests,
  reviewModerationRequest,
  type AuditRow,
  type ModerationRow,
} from "@/lib/panelApi";

function ModerationBody() {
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
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-medium text-[var(--ink)]">
            Moderatsiya navbati
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Ijarachi yuborgan o&apos;zgarishlar faqat tasdiqlangandan keyin saytga chiqadi.
          </p>
        </div>

        <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-1">
          {[
            { id: "pending" as const, label: "Kutilmoqda" },
            { id: "approved" as const, label: "Tasdiqlangan" },
            { id: "rejected" as const, label: "Rad etilgan" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === tab.id
                  ? "bg-[var(--ink)] text-white"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-44 animate-pulse rounded-3xl bg-[var(--surface)]" />
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--ink-muted)]">
          Bu bo&apos;limda hozircha so&apos;rovlar yo&apos;q.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((req) => (
            <article
              key={req.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-base font-semibold text-[var(--ink)]">
                    {req.store_name}
                  </span>
                  <span className="ml-2 rounded-full bg-[var(--bg)] px-2.5 py-0.5 text-xs text-[var(--ink-muted)]">
                    {req.floor_number}-qavat · #{req.id}
                  </span>
                </div>
                <span className="text-xs text-[var(--ink-muted)]">
                  {new Date(req.created_at).toLocaleString()}
                </span>
              </div>

              <div className="mt-3 rounded-xl bg-[var(--bg)] p-3 text-xs text-[var(--ink)] space-y-1">
                {Object.entries(req.payload_json || {}).map(([k, v]) => (
                  <div key={k}>
                    <span className="font-semibold text-[var(--ink-muted)]">{k}:</span>{" "}
                    <span>{String(v)}</span>
                  </div>
                ))}
              </div>

              {req.status === "pending" ? (
                <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <input
                    type="text"
                    value={notes[req.id] || ""}
                    onChange={(e) =>
                      setNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                    }
                    placeholder="Admin izohi (ixtiyoriy)..."
                    className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs text-[var(--ink)] focus:border-[var(--copper)] focus:outline-none"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => void handleReview(req.id, "approved")}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--copper)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--copper-hover)] disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Tasdiqlash
                    </button>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => void handleReview(req.id, "rejected")}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--copper-soft)] disabled:opacity-50"
                    >
                      <X className="h-3.5 w-3.5" />
                      Rad etish
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 text-xs text-[var(--ink-muted)]">
                  Tekshiruvchi: <b>{req.reviewed_by_username || "—"}</b>
                  {req.review_note ? ` · Izoh: ${req.review_note}` : ""}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Audit Log */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-sm font-semibold text-[var(--ink)]">
          Oxirgi o&apos;zgarishlar jurnali (Audit log)
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                <th className="py-2 pr-3">Vaqt</th>
                <th className="py-2 pr-3">Kim</th>
                <th className="py-2 pr-3">Harakat</th>
                <th className="py-2">Ob&apos;ekt</th>
              </tr>
            </thead>
            <tbody>
              {audits.map((a) => (
                <tr key={a.id} className="border-b border-[var(--border)]/60">
                  <td className="py-2 pr-3 text-[var(--ink-muted)]">
                    {new Date(a.created_at).toLocaleString()}
                  </td>
                  <td className="py-2 pr-3 font-medium text-[var(--ink)]">
                    {a.actor_username}
                  </td>
                  <td className="py-2 pr-3 font-semibold text-[var(--copper)]">
                    {a.action}
                  </td>
                  <td className="py-2 text-[var(--ink-muted)]">
                    {a.target_model} #{a.target_id}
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

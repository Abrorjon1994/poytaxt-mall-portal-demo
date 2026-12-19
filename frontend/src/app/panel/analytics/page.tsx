"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { PanelShell } from "@/components/PanelShell";
import {
  downloadAnalyticsCsv,
  getAnalyticsSummary,
  type AnalyticsSummary,
} from "@/lib/panelApi";

function AnalyticsBody() {
  const [days, setDays] = useState(7);
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    getAnalyticsSummary(days)
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Yuklab bo'lmadi"))
      .finally(() => setLoading(false));
  }, [days]);

  const maxDaily = Math.max(1, ...(data?.daily_counts.map((d) => d.total) || [1]));
  const maxStore = Math.max(1, ...(data?.top_stores.map((s) => s.total) || [1]));
  const maxQuery = Math.max(1, ...(data?.top_queries.map((q) => q.total) || [1]));
  const webCount = data?.by_source.web || 0;
  const botCount = data?.by_source.bot || 0;
  const sourceTotal = Math.max(1, webCount + botCount);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-medium text-[var(--ink)]">
            Analitika va hisobotlar
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Tashriflar, qidiruvlar, do&apos;kon kartochkalari va aloqa bosishlari.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-1">
            {[
              { d: 1, label: "1 kun" },
              { d: 7, label: "7 kun" },
              { d: 30, label: "30 kun" },
            ].map((item) => (
              <button
                key={item.d}
                type="button"
                onClick={() => setDays(item.d)}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  days === item.d
                    ? "bg-[var(--ink)] text-white"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void downloadAnalyticsCsv(days)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--copper)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--copper-hover)]"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={2} />
            CSV eksport
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-2xl border border-[var(--copper-soft)] bg-[var(--copper-tint)] p-4 text-sm text-[var(--copper)]">
          {error}
        </p>
      )}

      {loading || !data ? (
        <div className="h-64 animate-pulse rounded-3xl bg-[var(--surface)]" />
      ) : (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <MetricCard label="Jami hodisalar" value={data.total_events} />
            <MetricCard label="Do'kon ko'rishlar" value={data.by_type.store_view || 0} />
            <MetricCard label="Qidiruvlar" value={data.by_type.search || 0} />
            <MetricCard label="Aloqa bosishlar" value={data.by_type.contact_click || 0} />
          </div>

          {/* Daily Activity + Web vs Bot */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-8">
              <h2 className="text-sm font-semibold text-[var(--ink)]">
                Kunlik faollik ({days} kun)
              </h2>
              {data.daily_counts.length === 0 ? (
                <p className="mt-4 text-xs text-[var(--ink-muted)]">Hali ma&apos;lumot yo&apos;q.</p>
              ) : (
                <div className="mt-5 flex h-44 items-end gap-2">
                  {data.daily_counts.map((d) => {
                    const pct = Math.max(8, Math.round((d.total / maxDaily) * 100));
                    return (
                      <div key={d.day} className="flex flex-1 flex-col items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-[var(--ink)]">
                          {d.total}
                        </span>
                        <div className="flex h-32 w-full items-end rounded-xl bg-[var(--bg)] p-1">
                          <div
                            style={{ height: `${pct}%` }}
                            className="w-full rounded-lg bg-[var(--copper)] transition-all"
                          />
                        </div>
                        <span className="text-[10px] text-[var(--ink-muted)]">
                          {d.day.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-4">
              <h2 className="text-sm font-semibold text-[var(--ink)]">Manbalar ulushi</h2>
              <div className="mt-5 space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-medium">
                    <span>Web sayt</span>
                    <span>
                      {webCount} ({Math.round((webCount / sourceTotal) * 100)}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[var(--bg)]">
                    <div
                      style={{ width: `${Math.round((webCount / sourceTotal) * 100)}%` }}
                      className="h-full rounded-full bg-[var(--ink)]"
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs font-medium">
                    <span>Telegram bot</span>
                    <span>
                      {botCount} ({Math.round((botCount / sourceTotal) * 100)}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[var(--bg)]">
                    <div
                      style={{ width: `${Math.round((botCount / sourceTotal) * 100)}%` }}
                      className="h-full rounded-full bg-[var(--copper)]"
                    />
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Top Stores & Top Queries */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <h2 className="text-sm font-semibold text-[var(--ink)]">
                Eng ko&apos;p ko&apos;rilgan do&apos;konlar
              </h2>
              <div className="mt-4 space-y-3">
                {data.top_stores.length === 0 ? (
                  <p className="text-xs text-[var(--ink-muted)]">Hali ma&apos;lumot yo&apos;q.</p>
                ) : (
                  data.top_stores.map((s) => (
                    <div key={s.store__slug}>
                      <div className="flex justify-between text-xs font-medium">
                        <span className="truncate text-[var(--ink)]">{s.store__name}</span>
                        <span className="font-semibold text-[var(--copper)]">{s.total}</span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--bg)]">
                        <div
                          style={{ width: `${Math.round((s.total / maxStore) * 100)}%` }}
                          className="h-full rounded-full bg-[var(--copper)]"
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <h2 className="text-sm font-semibold text-[var(--ink)]">
                Eng ko&apos;p qidirilgan so&apos;zlar
              </h2>
              <div className="mt-4 space-y-3">
                {data.top_queries.length === 0 ? (
                  <p className="text-xs text-[var(--ink-muted)]">Hali ma&apos;lumot yo&apos;q.</p>
                ) : (
                  data.top_queries.map((q) => (
                    <div key={q.query_text}>
                      <div className="flex justify-between text-xs font-medium">
                        <span className="truncate text-[var(--ink)]">{q.query_text}</span>
                        <span className="font-semibold text-[var(--ink)]">{q.total}</span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--bg)]">
                        <div
                          style={{ width: `${Math.round((q.total / maxQuery) * 100)}%` }}
                          className="h-full rounded-full bg-[var(--ink)]"
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="text-3xl font-semibold tabular-nums text-[var(--ink)]">{value}</div>
      <div className="mt-1 text-xs font-medium text-[var(--ink-muted)]">{label}</div>
    </div>
  );
}

export default function PanelAnalyticsPage() {
  return <PanelShell>{() => <AnalyticsBody />}</PanelShell>;
}

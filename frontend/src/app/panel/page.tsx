"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, BarChart3, CheckSquare, ShoppingBag, Store, Tag } from "lucide-react";
import { PanelShell } from "@/components/PanelShell";
import { getPanelOverview, roleLabelUz, type PanelUser } from "@/lib/panelApi";

function OverviewBody({ user }: { user: PanelUser }) {
  const [data, setData] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    getPanelOverview()
      .then(setData)
      .catch(() => setData(null));
  }, []);

  const isTenant = user.role === "tenant";

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <span className="inline-flex rounded-full bg-[var(--copper-tint)] px-3 py-1 text-xs font-semibold text-[var(--copper)]">
          {roleLabelUz(user.role)} kabineti
        </span>
        <h1 className="mt-2 font-display text-4xl font-medium text-[var(--ink)]">
          Xush kelibsiz, {user.full_name}
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          {isTenant
            ? "O'z do'koningiz ma'lumotlari va aksiyalarini moderatsiyaga yuborishingiz mumkin."
            : "Savdo majmuasining real holati, so'rovlar va ko'rsatkichlari bir joyda."}
        </p>
      </section>

      {isTenant ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <KpiCard
            label="Kutilayotgan so'rovlar"
            value={String(data?.pending_requests ?? "—")}
            icon={CheckSquare}
          />
          <KpiCard
            label="Faol aksiyalarim"
            value={String(data?.active_promos ?? "—")}
            icon={Tag}
          />
          <KpiCard
            label="Do'kon ko'rishlari (7 kun)"
            value={String(data?.store_views_7d ?? "—")}
            icon={BarChart3}
          />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard
            label="Faol do'konlar"
            value={String(data?.total_stores ?? "—")}
            icon={ShoppingBag}
          />
          <KpiCard
            label="Amaldagi aksiyalar"
            value={String(data?.active_promos ?? "—")}
            icon={Tag}
          />
          <KpiCard
            label="Moderatsiya navbati"
            value={String(data?.pending_moderation ?? "—")}
            icon={CheckSquare}
          />
          <KpiCard
            label="Hodisalar (7 kun)"
            value={String(data?.total_events_7d ?? "—")}
            icon={BarChart3}
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {isTenant && (
          <QuickAction
            href="/panel/my-store"
            title="Mening do'konim"
            desc="Ish vaqti, tavsif yoki yangi aksiya so'rovini yuborish"
            icon={Store}
          />
        )}
        {(user.role === "superadmin" || user.role === "content_manager") && (
          <QuickAction
            href="/panel/moderation"
            title="Moderatsiya navbati"
            desc="Ijarachi so'rovlarini tasdiqlash yoki rad etish"
            icon={CheckSquare}
          />
        )}
        {(user.role === "superadmin" || user.role === "analyst") && (
          <QuickAction
            href="/panel/analytics"
            title="Analitika va hisobotlar"
            desc="Kun/hafta/oy grafiklari, top qidiruvlar va CSV eksport"
            icon={BarChart3}
          />
        )}
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <Icon className="h-5 w-5 text-[var(--copper)]" strokeWidth={1.7} />
      <div className="mt-3 text-3xl font-semibold tabular-nums text-[var(--ink)]">{value}</div>
      <div className="mt-1 text-xs font-medium text-[var(--ink-muted)]">{label}</div>
    </div>
  );
}

function QuickAction({
  href,
  title,
  desc,
  icon: Icon,
}: {
  href: string;
  title: string;
  desc: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--copper-soft)]"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--copper-tint)] text-[var(--copper)]">
          <Icon className="h-5 w-5" strokeWidth={1.7} />
        </span>
        <div>
          <div className="text-sm font-semibold text-[var(--ink)]">{title}</div>
          <div className="mt-0.5 text-xs text-[var(--ink-muted)]">{desc}</div>
        </div>
      </div>
      <ArrowRight className="h-4 w-4 shrink-0 text-[var(--copper)] transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

export default function PanelOverviewPage() {
  return <PanelShell>{(user) => <OverviewBody user={user} />}</PanelShell>;
}

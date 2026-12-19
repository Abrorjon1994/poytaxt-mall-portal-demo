"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { loginPanel } from "@/lib/panelApi";

const DEMO_ROLES = [
  { username: "demo_admin", uz: "Superadmin", ru: "Суперадмин", descUz: "To'liq boshqaruv + rollar", descRu: "Полный доступ и роли" },
  { username: "demo_manager", uz: "Kontent-menejer", ru: "Контент-менеджер", descUz: "Do'konlar, aksiyalar, moderatsiya", descRu: "Магазины, акции, модерация" },
  { username: "demo_tenant", uz: "Ijarachi (Passo)", ru: "Арендатор (Passo)", descUz: "Faqat o'z do'koni kabineti", descRu: "Кабинет своего магазина" },
  { username: "demo_analyst", uz: "Analitik", ru: "Аналитик", descUz: "Hisobotlar va CSV eksport", descRu: "Отчёты и CSV-экспорт" },
];

export default function PanelLoginPage() {
  const router = useRouter();
  const { lang, setLang } = useLanguage();
  const ru = lang === "ru";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const doLogin = async (u: string, p: string) => {
    setError("");
    setSubmitting(true);
    try {
      const { user } = await loginPanel(u, p);
      if (user.role === "tenant") {
        router.replace("/panel/my-store");
      } else if (user.role === "analyst") {
        router.replace("/panel/analytics");
      } else {
        router.replace("/panel");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kirishda xatolik yuz berdi.");
    } finally {
      setSubmitting(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void doLogin(username, password);
  };

  return (
    <div className="mx-auto max-w-lg space-y-6 px-4 py-10">
      <div className="flex items-center justify-between">
        <div className="font-display text-2xl font-semibold tracking-[0.18em] text-[var(--ink)]">
          POYTAXT
        </div>
        <div className="flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-0.5">
          <button
            type="button"
            onClick={() => setLang("uz")}
            className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold ${
              lang === "uz" ? "bg-[var(--ink)] text-white" : "text-[var(--ink-muted)]"
            }`}
          >
            UZ
          </button>
          <button
            type="button"
            onClick={() => setLang("ru")}
            className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold ${
              lang === "ru" ? "bg-[var(--ink)] text-white" : "text-[var(--ink-muted)]"
            }`}
          >
            RU
          </button>
        </div>
      </div>
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--copper-tint)] px-3 py-1 text-xs font-semibold text-[var(--copper)]">
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.8} />
          {ru ? "Панель управления" : "Boshqaruv kabineti"}
        </div>
        <h1 className="mt-3 font-display text-4xl font-medium text-[var(--ink)]">
          {ru ? "Вход в систему" : "Tizimga kirish"}
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          {ru
            ? "Откроется кабинет согласно вашей роли (Суперадмин, Менеджер, Арендатор, Аналитик)."
            : "Rolingizga mos kabinet avtomatik ochiladi (Superadmin, Menejer, Ijarachi, Analitik)."}
        </p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="demo_admin"
              className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--copper)] focus:bg-[var(--surface)] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              Parol
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--copper)] focus:bg-[var(--surface)] focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-[var(--copper-soft)] bg-[var(--copper-tint)] px-3.5 py-2 text-xs font-medium text-[var(--copper)]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--copper)] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--copper-hover)] disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" strokeWidth={1.8} />
            {submitting ? "Tekshirilmoqda..." : "Kirish"}
          </button>
        </form>
      </section>

      {/* Quick Demo Role Switcher for Portfolio & Client Walkthrough */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
          Tezkor demo kirish (4 ta rol)
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {DEMO_ROLES.map((item) => (
            <button
              key={item.username}
              type="button"
              disabled={submitting}
              onClick={() => void doLogin(item.username, "Demo1234!")}
              className="cursor-pointer rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3 text-left transition-colors hover:border-[var(--copper-soft)] hover:bg-[var(--surface-muted)]"
            >
              <div className="text-sm font-semibold text-[var(--ink)]">
                {ru ? item.ru : item.uz}
              </div>
              <div className="mt-0.5 text-xs text-[var(--ink-muted)]">
                {ru ? item.descRu : item.descUz}
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

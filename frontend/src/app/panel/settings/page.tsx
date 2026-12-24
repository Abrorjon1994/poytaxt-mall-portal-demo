"use client";

import { useState } from "react";
import { KeyRound, Save } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { PanelShell } from "@/components/PanelShell";
import { changePassword, updateProfile, type PanelUser } from "@/lib/panelApi";

function SettingsBody({ user }: { user: PanelUser }) {
  const { lang } = useLanguage();
  const ru = lang === "ru";

  const [fullName, setFullName] = useState(user.full_name);
  const [email, setEmail] = useState(user.email || "");
  const [telegramId, setTelegramId] = useState(
    user.telegram_id ? String(user.telegram_id) : ""
  );
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const onSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg("");
    setProfileErr("");
    try {
      const cleanedTg = telegramId.trim();
      const tgPayload = cleanedTg ? Number(cleanedTg) : null;
      if (cleanedTg && (!Number.isInteger(tgPayload) || (tgPayload ?? 0) <= 0)) {
        setProfileErr(
          ru
            ? "Telegram ID должен быть положительным числом."
            : "Telegram ID musbat son bo'lishi kerak."
        );
        return;
      }
      await updateProfile({
        full_name: fullName,
        email,
        telegram_id: tgPayload,
      });
      setProfileMsg(ru ? "Профиль сохранён." : "Profil ma'lumotlari saqlandi.");
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : "Error");
    } finally {
      setSavingProfile(false);
    }
  };

  const onChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPw(true);
    setPwMsg("");
    setPwErr("");
    try {
      await changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setPwMsg(ru ? "Пароль успешно обновлён." : "Parol muvaffaqiyatli yangilandi.");
    } catch (err) {
      setPwErr(err instanceof Error ? err.message : "Error");
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl font-medium text-[var(--ink)]">
          {ru ? "Настройки профиля" : "Profil sozlamalari"}
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          {ru
            ? "Обновите имя, email или пароль вашей учётной записи."
            : "Ismingiz, emailingiz yoki parolingizni shu yerdan yangilashingiz mumkin."}
        </p>
      </div>

      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="text-base font-semibold text-[var(--ink)]">
          {ru ? "Личные данные" : "Shaxsiy ma'lumotlar"}
        </h2>
        <form onSubmit={onSaveProfile} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-[var(--ink-muted)]">
              {ru ? "Имя" : "Ism"}
            </label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--ink-muted)]">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-[var(--ink-muted)]">
              Telegram ID ({ru ? "необязательно" : "ixtiyoriy"})
            </label>
            <input
              inputMode="numeric"
              placeholder="123456789"
              value={telegramId}
              onChange={(e) => setTelegramId(e.target.value.replace(/[^\d]/g, ""))}
              className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)]"
            />
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              {ru
                ? "Узнайте ID в боте командой /ijarachi или /staff. Привязка открывает рабочий статус в Telegram."
                : "ID raqamni botda /ijarachi yoki /staff buyrug'i orqali oling. Bog'langach Telegram orqali ishchi ma'lumotlar ochiladi."}
            </p>
          </div>
          {profileErr && (
            <p className="sm:col-span-2 rounded-xl bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-800">
              {profileErr}
            </p>
          )}
          {profileMsg && (
            <p className="sm:col-span-2 rounded-xl bg-emerald-50 px-3.5 py-2 text-sm font-medium text-emerald-800">
              {profileMsg}
            </p>
          )}
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--ink)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {ru ? "Сохранить" : "Saqlash"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="text-base font-semibold text-[var(--ink)]">
          {ru ? "Смена пароля" : "Parolni o'zgartirish"}
        </h2>
        <form onSubmit={onChangePassword} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-[var(--ink-muted)]">
              {ru ? "Текущий пароль" : "Joriy parol"}
            </label>
            <input
              required
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--ink-muted)]">
              {ru ? "Новый пароль (мин. 6)" : "Yangi parol (kamida 6 belgi)"}
            </label>
            <input
              required
              minLength={6}
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)]"
            />
          </div>
          {pwErr && (
            <p className="sm:col-span-2 rounded-xl bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-800">
              {pwErr}
            </p>
          )}
          {pwMsg && (
            <p className="sm:col-span-2 rounded-xl bg-emerald-50 px-3.5 py-2 text-sm font-medium text-emerald-800">
              {pwMsg}
            </p>
          )}
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={savingPw}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--copper)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--copper-hover)] disabled:opacity-60"
            >
              <KeyRound className="h-4 w-4" />
              {ru ? "Обновить пароль" : "Parolni yangilash"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function PanelSettingsPage() {
  return <PanelShell>{(user) => <SettingsBody user={user} />}</PanelShell>;
}

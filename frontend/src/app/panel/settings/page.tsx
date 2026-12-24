"use client";

import { useState } from "react";
import { CheckCircle2, Copy, ExternalLink, KeyRound, Link2, RefreshCw, Save, Unlink } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { PanelShell } from "@/components/PanelShell";
import {
  changePassword,
  createTelegramLinkToken,
  getCurrentUser,
  unlinkTelegram,
  updateProfile,
  type PanelUser,
  type TelegramLinkResponse,
} from "@/lib/panelApi";

function SettingsBody({ user }: { user: PanelUser }) {
  const { lang } = useLanguage();
  const ru = lang === "ru";

  const [fullName, setFullName] = useState(user.full_name);
  const [email, setEmail] = useState(user.email || "");
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [linkedTgId, setLinkedTgId] = useState<number | null>(user.telegram_id);
  const [linkData, setLinkData] = useState<TelegramLinkResponse | null>(null);
  const [tgBusy, setTgBusy] = useState(false);
  const [tgMsg, setTgMsg] = useState("");
  const [tgErr, setTgErr] = useState("");
  const [copied, setCopied] = useState(false);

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
      await updateProfile({ full_name: fullName, email });
      setProfileMsg(ru ? "Профиль сохранён." : "Profil ma'lumotlari saqlandi.");
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : "Error");
    } finally {
      setSavingProfile(false);
    }
  };

  const onStartTelegramLink = async () => {
    setTgBusy(true);
    setTgMsg("");
    setTgErr("");
    try {
      const data = await createTelegramLinkToken();
      setLinkData(data);
    } catch (err) {
      setTgErr(err instanceof Error ? err.message : "Error");
    } finally {
      setTgBusy(false);
    }
  };

  const onRefreshTelegramStatus = async () => {
    setTgBusy(true);
    setTgErr("");
    try {
      const fresh = await getCurrentUser();
      setLinkedTgId(fresh.telegram_id);
      if (fresh.telegram_id) {
        setLinkData(null);
        setTgMsg(ru ? "Telegram успешно привязан!" : "Telegram muvaffaqiyatli ulandi!");
      }
    } catch (err) {
      setTgErr(err instanceof Error ? err.message : "Error");
    } finally {
      setTgBusy(false);
    }
  };

  const onUnlinkTelegram = async () => {
    setTgBusy(true);
    setTgMsg("");
    setTgErr("");
    try {
      await unlinkTelegram();
      setLinkedTgId(null);
      setLinkData(null);
      setTgMsg(ru ? "Telegram отвязан." : "Telegram uzildi.");
    } catch (err) {
      setTgErr(err instanceof Error ? err.message : "Error");
    } finally {
      setTgBusy(false);
    }
  };

  const onCopyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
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
            ? "Обновите имя, email, привязку Telegram или пароль вашей учётной записи."
            : "Ismingiz, emailingiz, Telegram ulanishi yoki parolingizni shu yerdan boshqaring."}
        </p>
      </div>

      {/* 1-Click Telegram Link Section */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--ink)]">
              {ru ? "Привязка Telegram-бота" : "Telegram botga ulash"}
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              {ru
                ? "Подключите свой Telegram в 1 клик, чтобы получать рабочий статус по команде /ijarachi или /staff."
                : "ID raqam yozmasdan 1 klikda ulang — botda /ijarachi yoki /staff orqali ishchi ma'lumotlarni ko'rasiz."}
            </p>
          </div>
          {linkedTgId ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {ru ? `Подключён (ID: ${linkedTgId})` : `Ulangan (ID: ${linkedTgId})`}
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-[var(--bg)] px-3 py-1 text-xs font-medium text-[var(--ink-muted)]">
              {ru ? "Не подключён" : "Ulanmagan"}
            </span>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          {linkedTgId ? (
            <>
              <button
                type="button"
                disabled={tgBusy}
                onClick={() => void onStartTelegramLink()}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--copper)] disabled:opacity-60"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {ru ? "Сменить Telegram" : "Boshqa Telegram'ga ulash"}
              </button>
              <button
                type="button"
                disabled={tgBusy}
                onClick={() => void onUnlinkTelegram()}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 transition-colors hover:bg-rose-100 disabled:opacity-60"
              >
                <Unlink className="h-3.5 w-3.5" />
                {ru ? "Отвязать" : "Uzish"}
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={tgBusy}
              onClick={() => void onStartTelegramLink()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#229ED9] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1B8AC0] disabled:opacity-60"
            >
              <Link2 className="h-4 w-4" />
              {ru ? "Подключить Telegram" : "Telegram'ga ulash"}
            </button>
          )}
        </div>

        {linkData && (
          <div className="mt-4 space-y-3 rounded-2xl border border-[#CBE7F6] bg-[#F2FAFE] p-4">
            <p className="text-sm font-medium text-[var(--ink)]">
              {ru
                ? "Одноразовая ссылка создана (действует 10 минут):"
                : "Bir martalik ulash kodi yaratildi (10 daqiqa amal qiladi):"}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {linkData.deep_link && (
                <a
                  href={linkData.deep_link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#229ED9] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B8AC0]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {ru ? "Открыть Telegram и нажать Start" : "Telegram'ni ochish va Start bosish"}
                </a>
              )}
              <button
                type="button"
                onClick={() => void onCopyCommand(linkData.command)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-white px-3.5 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[#229ED9]"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied
                  ? ru
                    ? "Скопировано"
                    : "Nusxalandi"
                  : linkData.command}
              </button>
              <button
                type="button"
                disabled={tgBusy}
                onClick={() => void onRefreshTelegramStatus()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50 disabled:opacity-60"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {ru ? "Проверить статус" : "Holatni yangilash"}
              </button>
            </div>
            {!linkData.deep_link && (
              <p className="text-xs text-[var(--ink-muted)]">
                {ru
                  ? "Отправьте скопированную команду нашему боту в Telegram, затем нажмите «Проверить статус»."
                  : "Yuqoridagi buyruqni nusxalab Telegram botga yuboring, so'ng «Holatni yangilash» ni bosing."}
              </p>
            )}
          </div>
        )}

        {tgErr && (
          <p className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-800">
            {tgErr}
          </p>
        )}
        {tgMsg && (
          <p className="mt-3 rounded-xl bg-emerald-50 px-3.5 py-2 text-sm font-medium text-emerald-800">
            {tgMsg}
          </p>
        )}
      </section>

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

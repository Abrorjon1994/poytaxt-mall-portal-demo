"use client";

import { useCallback, useEffect, useState } from "react";
import { Send } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { PanelShell } from "@/components/PanelShell";
import { pickText } from "@/lib/i18n";
import {
  getTenantMyStore,
  notifyBadgeRefresh,
  submitTenantRequest,
  type PanelPromoRow,
  type PanelStoreCompact,
} from "@/lib/panelApi";

function TenantStoreBody() {
  const { lang } = useLanguage();
  const ru = lang === "ru";

  const [store, setStore] = useState<PanelStoreCompact | null>(null);
  const [promos, setPromos] = useState<PanelPromoRow[]>([]);
  const [mode, setMode] = useState<"store_update" | "promo_request">("store_update");

  const [workingHours, setWorkingHours] = useState("");
  const [phone, setPhone] = useState("");
  const [descriptionUz, setDescriptionUz] = useState("");

  const [promoTitleUz, setPromoTitleUz] = useState("");
  const [promoTitleRu, setPromoTitleRu] = useState("");
  const [promoDiscount, setPromoDiscount] = useState("");
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    const storeData = await getTenantMyStore();
    setStore(storeData.store);
    setPromos(storeData.promotions);
    setWorkingHours(storeData.store.working_hours);
    setPhone(storeData.store.phone);
    setDescriptionUz(storeData.store.description_uz);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setNotice("");
    try {
      const payload: Record<string, string> =
        mode === "store_update"
          ? {
              request_type: "store_update",
              working_hours: workingHours,
              phone,
              description_uz: descriptionUz,
              message,
            }
          : {
              request_type: "promo_request",
              promo_title_uz: promoTitleUz,
              promo_title_ru: promoTitleRu || promoTitleUz,
              promo_discount: promoDiscount,
              message,
            };
      await submitTenantRequest(payload);
      setMessage("");
      setPromoTitleUz("");
      setPromoTitleRu("");
      setPromoDiscount("");
      setNotice(
        ru
          ? "Заявка отправлена на модерацию! Отслеживайте статус в «Мои заявки»."
          : "So'rovingiz moderatsiyaga yuborildi! Holatini «So'rovlarim» bo'limida kuzating."
      );
      notifyBadgeRefresh();
    } finally {
      setSubmitting(false);
    }
  };

  if (!store) {
    return <div className="h-56 animate-pulse rounded-3xl bg-[var(--surface)]" />;
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <span className="inline-flex rounded-full bg-[var(--copper-tint)] px-3 py-1 text-xs font-semibold text-[var(--copper)]">
          {store.floor_number}-{ru ? "этаж" : "qavat"} ·{" "}
          {pickText(lang, store.category_name_uz, store.category_name_ru)}
        </span>
        <h1 className="mt-2 font-display text-4xl font-medium text-[var(--ink)]">
          {store.name}
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          {pickText(lang, store.description_uz, store.description_ru)}
        </p>
        <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-[var(--ink)]">
          <span>
            {ru ? "Часы работы" : "Ish vaqti"}: {store.working_hours}
          </span>
          <span>
            {ru ? "Телефон" : "Telefon"}: {store.phone}
          </span>
          <span>
            {ru ? "Активные акции" : "Faol aksiyalar"}:{" "}
            {promos.filter((p) => p.is_currently_active).length}
          </span>
        </div>
      </section>

      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[var(--ink)]">
            {ru ? "Обновление магазина или акция" : "Do'kon ma'lumoti yoki yangi aksiya"}
          </h2>
          <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--bg)] p-1">
            <button
              type="button"
              onClick={() => setMode("store_update")}
              className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold ${
                mode === "store_update" ? "bg-[var(--ink)] text-white" : "text-[var(--ink-muted)]"
              }`}
            >
              {ru ? "Данные магазина" : "Do'kon ma'lumoti"}
            </button>
            <button
              type="button"
              onClick={() => setMode("promo_request")}
              className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold ${
                mode === "promo_request" ? "bg-[var(--ink)] text-white" : "text-[var(--ink-muted)]"
              }`}
            >
              {ru ? "Новая акция" : "Yangi aksiya"}
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === "store_update" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)]">
                  {ru ? "Часы работы" : "Ish vaqti"}
                </label>
                <input
                  value={workingHours}
                  onChange={(e) => setWorkingHours(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)]">
                  {ru ? "Телефон" : "Telefon"}
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[var(--ink-muted)]">
                  {ru ? "Описание (UZ)" : "Tavsif (UZ)"}
                </label>
                <textarea
                  rows={2}
                  value={descriptionUz}
                  onChange={(e) => setDescriptionUz(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)]">
                  {ru ? "Заголовок акции (UZ) *" : "Aksiya sarlavhasi (UZ) *"}
                </label>
                <input
                  required
                  value={promoTitleUz}
                  onChange={(e) => setPromoTitleUz(e.target.value)}
                  placeholder="Bahorgi kolleksiyaga -20%"
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)]">
                  {ru ? "Скидка" : "Chegirma belgisi"}
                </label>
                <input
                  value={promoDiscount}
                  onChange={(e) => setPromoDiscount(e.target.value)}
                  placeholder="-20% / 1+1"
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[var(--ink-muted)]">
                  {ru ? "Заголовок акции (RU)" : "Aksiya sarlavhasi (RU)"}
                </label>
                <input
                  value={promoTitleRu}
                  onChange={(e) => setPromoTitleRu(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)]">
              {ru ? "Комментарий для модератора" : "Qo'shimcha izoh (admin uchun)"}
            </label>
            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
            />
          </div>

          {notice && (
            <p className="rounded-xl bg-emerald-50 px-3.5 py-2 text-sm font-medium text-emerald-800">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--copper)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--copper-hover)] disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {submitting ? "..." : ru ? "Отправить на модерацию" : "Moderatsiyaga yuborish"}
          </button>
        </form>
      </section>
    </div>
  );
}

export default function PanelMyStorePage() {
  return <PanelShell>{() => <TenantStoreBody />}</PanelShell>;
}

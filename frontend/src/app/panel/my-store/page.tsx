"use client";

import { useCallback, useEffect, useState } from "react";
import { Send } from "lucide-react";
import { PanelShell } from "@/components/PanelShell";
import {
  getTenantMyStore,
  getTenantRequests,
  submitTenantRequest,
  type ModerationRow,
  type PanelPromoRow,
  type PanelStoreCompact,
} from "@/lib/panelApi";

function TenantCabinetBody() {
  const [store, setStore] = useState<PanelStoreCompact | null>(null);
  const [promos, setPromos] = useState<PanelPromoRow[]>([]);
  const [requests, setRequests] = useState<ModerationRow[]>([]);
  const [mode, setMode] = useState<"store_update" | "promo_request">("store_update");

  // Store update fields
  const [workingHours, setWorkingHours] = useState("");
  const [phone, setPhone] = useState("");
  const [descriptionUz, setDescriptionUz] = useState("");

  // Promo request fields
  const [promoTitleUz, setPromoTitleUz] = useState("");
  const [promoTitleRu, setPromoTitleRu] = useState("");
  const [promoDiscount, setPromoDiscount] = useState("");
  const [message, setMessage] = useState("");

  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    const [storeData, reqData] = await Promise.all([
      getTenantMyStore(),
      getTenantRequests(),
    ]);
    setStore(storeData.store);
    setPromos(storeData.promotions);
    setRequests(reqData);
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
      setNotice("So'rovingiz admin moderatsiya navbatiga yuborildi!");
      await load();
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
          {store.floor_number}-qavat · {store.category_name_uz}
        </span>
        <h1 className="mt-2 font-display text-4xl font-medium text-[var(--ink)]">
          {store.name}
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">{store.description_uz}</p>
        <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-[var(--ink)]">
          <span>Ish vaqti: {store.working_hours}</span>
          <span>Telefon: {store.phone}</span>
          <span>Faol aksiyalar: {promos.filter((p) => p.is_currently_active).length}</span>
        </div>
      </section>

      {/* Submission Form */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[var(--ink)]">
            Moderatsiyaga yangilanish yuborish
          </h2>
          <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--bg)] p-1">
            <button
              type="button"
              onClick={() => setMode("store_update")}
              className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold ${
                mode === "store_update"
                  ? "bg-[var(--ink)] text-white"
                  : "text-[var(--ink-muted)]"
              }`}
            >
              Do&apos;kon ma&apos;lumoti
            </button>
            <button
              type="button"
              onClick={() => setMode("promo_request")}
              className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold ${
                mode === "promo_request"
                  ? "bg-[var(--ink)] text-white"
                  : "text-[var(--ink-muted)]"
              }`}
            >
              Yangi aksiya
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === "store_update" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)]">
                  Ish vaqti
                </label>
                <input
                  value={workingHours}
                  onChange={(e) => setWorkingHours(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)]">
                  Telefon
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[var(--ink-muted)]">
                  Tavsif (UZ)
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
                  Aksiya sarlavhasi (UZ) *
                </label>
                <input
                  required
                  value={promoTitleUz}
                  onChange={(e) => setPromoTitleUz(e.target.value)}
                  placeholder="Masalan: Bahorgi kolleksiyaga -20%"
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)]">
                  Chegirma belgisi
                </label>
                <input
                  value={promoDiscount}
                  onChange={(e) => setPromoDiscount(e.target.value)}
                  placeholder="-20% yoki 1+1"
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[var(--ink-muted)]">
                  Aksiya sarlavhasi (RU)
                </label>
                <input
                  value={promoTitleRu}
                  onChange={(e) => setPromoTitleRu(e.target.value)}
                  placeholder="Скидка -20% на весеннюю коллекцию"
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)]">
              Qo&apos;shimcha izoh (admin uchun)
            </label>
            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Shartlar yoki muddat..."
              className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
            />
          </div>

          {notice && (
            <p className="rounded-xl bg-[var(--copper-tint)] px-3.5 py-2 text-xs font-semibold text-[var(--copper)]">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--copper)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--copper-hover)] disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {submitting ? "Yuborilmoqda..." : "Moderatsiyaga yuborish"}
          </button>
        </form>
      </section>

      {/* Tenant Request History */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="text-base font-semibold text-[var(--ink)]">
          Yuborilgan so&apos;rovlarim ({requests.length})
        </h2>
        <div className="mt-4 space-y-2.5">
          {requests.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)]">Hali so&apos;rov yuborilmagan.</p>
          ) : (
            requests.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-xs"
              >
                <div>
                  <span className="font-semibold text-[var(--ink)]">#{r.id}</span>{" "}
                  <span className="text-[var(--ink-muted)]">
                    {r.payload_json.promo_title_uz ||
                      r.payload_json.working_hours ||
                      r.payload_json.message ||
                      "Yangilanish"}
                  </span>
                  {r.review_note && (
                    <span className="ml-2 text-[var(--copper)]">· {r.review_note}</span>
                  )}
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold ${
                    r.status === "approved"
                      ? "bg-emerald-100 text-emerald-800"
                      : r.status === "rejected"
                      ? "bg-rose-100 text-rose-800"
                      : "bg-[var(--copper-tint)] text-[var(--copper)]"
                  }`}
                >
                  {r.status === "approved"
                    ? "Tasdiqlangan"
                    : r.status === "rejected"
                    ? "Rad etilgan"
                    : "Kutilmoqda"}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

export default function PanelMyStorePage() {
  return <PanelShell>{() => <TenantCabinetBody />}</PanelShell>;
}

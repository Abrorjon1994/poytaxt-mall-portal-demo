"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { PanelShell } from "@/components/PanelShell";
import {
  createPanelPromo,
  getPanelPromos,
  getPanelStores,
  patchPanelPromo,
  type PanelPromoRow,
  type PanelStoreRow,
} from "@/lib/panelApi";

function PromosAdminBody() {
  const [promos, setPromos] = useState<PanelPromoRow[]>([]);
  const [stores, setStores] = useState<PanelStoreRow[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [storeId, setStoreId] = useState("");
  const [titleUz, setTitleUz] = useState("");
  const [titleRu, setTitleRu] = useState("");
  const [discount, setDiscount] = useState("-20%");
  const [daysValid, setDaysValid] = useState(14);

  const load = async () => {
    const [p, s] = await Promise.all([getPanelPromos(), getPanelStores()]);
    setPromos(p);
    setStores(s);
    if (!storeId && s.length > 0) setStoreId(String(s[0].id));
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const ends = new Date(Date.now() + daysValid * 86400_000).toISOString();
    await createPanelPromo({
      store: Number(storeId),
      title_uz: titleUz,
      title_ru: titleRu || titleUz,
      description_uz: "",
      description_ru: "",
      discount_label: discount,
      ends_at: ends,
      is_active: true,
    });
    setTitleUz("");
    setTitleRu("");
    setShowForm(false);
    await load();
  };

  const togglePromo = async (promo: PanelPromoRow) => {
    await patchPanelPromo(promo.id, { is_active: !promo.is_active });
    await load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl font-medium text-[var(--ink)]">
            Aksiyalar ({promos.length})
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Muddati tugagan aksiyalar ommaviy saytdan avtomatik yashiriladi.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--copper)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--copper-hover)]"
        >
          <Plus className="h-4 w-4" />
          Yangi aksiya
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 gap-3 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:grid-cols-2"
        >
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)]">
              Do&apos;kon
            </label>
            <select
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
            >
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.floor_number}-qavat)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)]">
              Chegirma / Muddat (kun)
            </label>
            <div className="mt-1 flex gap-2">
              <input
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="w-1/2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={1}
                max={90}
                value={daysValid}
                onChange={(e) => setDaysValid(Number(e.target.value))}
                className="w-1/2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)]">
              Sarlavha (UZ) *
            </label>
            <input
              required
              value={titleUz}
              onChange={(e) => setTitleUz(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)]">
              Sarlavha (RU)
            </label>
            <input
              value={titleRu}
              onChange={(e) => setTitleRu(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button
              type="submit"
              className="cursor-pointer rounded-full bg-[var(--ink)] px-5 py-2 text-xs font-semibold text-white"
            >
              Saqlash
            </button>
            <button
              type="button"
              onClick={() => {
                setTitleUz("");
                setTitleRu("");
                setShowForm(false);
              }}
              className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--bg)] px-5 py-2 text-xs font-medium text-[var(--ink)]"
            >
              Bekor qilish
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        {promos.map((p) => (
          <div
            key={p.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
          >
            <div>
              <div className="flex items-center gap-2">
                {p.discount_label && (
                  <span className="rounded-full bg-[var(--copper)] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    {p.discount_label}
                  </span>
                )}
                <span className="text-sm font-semibold text-[var(--ink)]">{p.title_uz}</span>
              </div>
              <div className="mt-1 text-xs text-[var(--ink-muted)]">
                {p.store_name} · Tugash sanasi: {new Date(p.ends_at).toLocaleDateString()}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void togglePromo(p)}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold ${
                p.is_currently_active
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-slate-200 text-slate-700"
              }`}
            >
              {p.is_currently_active ? "Faol" : "Nofaol / Tugagan"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PanelPromosPage() {
  return <PanelShell>{() => <PromosAdminBody />}</PanelShell>;
}

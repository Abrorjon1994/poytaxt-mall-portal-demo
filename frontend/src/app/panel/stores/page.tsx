"use client";

import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { PanelShell } from "@/components/PanelShell";
import {
  getPanelStores,
  importPanelProducts,
  patchPanelStore,
  type PanelStoreRow,
  type ProductImportResult,
} from "@/lib/panelApi";

const PRESET_REASONS = [
  { uz: "Ta'mir / rekonstruksiya", ru: "Ремонт / реконструкция" },
  { uz: "Vaqtincha yopiq", ru: "Временно закрыт" },
  { uz: "Ijara shartnomasi tugagan", ru: "Истёк срок аренды" },
  { uz: "Ma'lumotlar tekshirilmoqda", ru: "Проверка данных" },
];

function StoresAdminBody() {
  const { lang } = useLanguage();
  const ru = lang === "ru";

  const [stores, setStores] = useState<PanelStoreRow[]>([]);
  const [floor, setFloor] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // Mandatory deactivation reason modal state
  const [deactivatingStore, setDeactivatingStore] = useState<PanelStoreRow | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<string>(PRESET_REASONS[0].uz);
  const [reasonText, setReasonText] = useState("");
  const [savingReason, setSavingReason] = useState(false);

  // CSV / Excel bulk product import state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ProductImportResult | null>(null);
  const [importError, setImportError] = useState("");

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setImporting(true);
    setImportError("");
    setImportResult(null);
    try {
      const res = await importPanelProducts(file);
      setImportResult(res);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Import xatosi");
    } finally {
      setImporting(false);
    }
  };

  const downloadCsvTemplate = () => {
    const csv =
      "store_slug,name_uz,name_ru,price_uzs,description_uz,in_stock\n" +
      "atelier-nur,Yangi palto,Новое пальто,890000,Kuzgi kolleksiya,true\n";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "poytaxt-products-template.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const load = () => {
    setLoading(true);
    getPanelStores()
      .then(setStores)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleToggleClick = async (store: PanelStoreRow) => {
    if (store.is_active) {
      setDeactivatingStore(store);
      setSelectedPreset(PRESET_REASONS[0].uz);
      setReasonText(ru ? PRESET_REASONS[0].ru : PRESET_REASONS[0].uz);
      return;
    }
    const updated = await patchPanelStore(store.id, { is_active: true });
    setStores((prev) =>
      prev.map((s) =>
        s.id === store.id
          ? { ...s, is_active: updated.is_active, deactivation_reason: "" }
          : s
      )
    );
  };

  const confirmDeactivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deactivatingStore || !reasonText.trim()) return;
    setSavingReason(true);
    try {
      const updated = await patchPanelStore(deactivatingStore.id, {
        is_active: false,
        deactivation_reason: reasonText.trim(),
      });
      setStores((prev) =>
        prev.map((s) =>
          s.id === deactivatingStore.id
            ? {
                ...s,
                is_active: updated.is_active,
                deactivation_reason: updated.deactivation_reason,
              }
            : s
        )
      );
      setDeactivatingStore(null);
      setReasonText("");
    } finally {
      setSavingReason(false);
    }
  };

  const filtered = stores.filter((s) => {
    if (floor && String(s.floor_number) !== floor) return false;
    if (search && !s.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl font-medium text-[var(--ink)]">
            {ru ? `Магазины (${filtered.length})` : `Do'konlar (${filtered.length})`}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            {ru
              ? "При отключении магазина обязательно указывается причина (сохраняется в Audit log)."
              : "Do'konni nofaol qilishda sabab ko'rsatish majburiy (Audit jurnalida saqlanadi)."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={ru ? "Название магазина..." : "Do'kon nomi..."}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm text-[var(--ink)]"
          />
          <select
            value={floor}
            onChange={(e) => setFloor(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)]"
          >
            <option value="">{ru ? "Все этажи" : "Barcha qavatlar"}</option>
            <option value="1">1-{ru ? "этаж" : "qavat"}</option>
            <option value="2">2-{ru ? "этаж" : "qavat"}</option>
            <option value="3">3-{ru ? "этаж" : "qavat"}</option>
          </select>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={downloadCsvTemplate}
            className="cursor-pointer rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--bg)]"
          >
            {ru ? "Шаблон CSV" : "Shablon (.csv)"}
          </button>
          <button
            type="button"
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
            className="cursor-pointer rounded-xl bg-[var(--ink)] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {importing
              ? ru
                ? "Импорт..."
                : "Yuklanmoqda..."
              : ru
              ? "Импорт CSV / Excel"
              : "CSV / Excel import"}
          </button>
        </div>
      </div>

      {importError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {importError}
        </div>
      )}

      {importResult && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <p className="font-semibold">
            {ru
              ? `Импорт завершён: добавлено ${importResult.created}, обновлено ${importResult.updated}, ошибок: ${importResult.errors.length}`
              : `Import yakunlandi: qo'shildi ${importResult.created}, yangilandi ${importResult.updated}, xatolar: ${importResult.errors.length}`}
          </p>
          {importResult.errors.length > 0 && (
            <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-xs text-red-700">
              {importResult.errors.slice(0, 5).map((err, i) => (
                <li key={i}>
                  Row {err.row}: {err.error}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="overflow-x-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        {loading ? (
          <div className="h-48 animate-pulse rounded-2xl bg-[var(--bg)]" />
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs text-[var(--ink-muted)]">
                <th className="py-2.5 pr-3">{ru ? "Магазин" : "Do'kon"}</th>
                <th className="py-2.5 pr-3">{ru ? "Этаж / Зона" : "Qavat / Zona"}</th>
                <th className="py-2.5 pr-3">{ru ? "Категория" : "Kategoriya"}</th>
                <th className="py-2.5 pr-3">{ru ? "Часы" : "Ish vaqti"}</th>
                <th className="py-2.5">{ru ? "Статус" : "Holat"}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id} className="border-b border-[var(--border)]/60">
                  <td className="py-3 pr-3">
                    <div className="font-semibold text-[var(--ink)]">{s.name}</div>
                    {!s.is_active && s.deactivation_reason && (
                      <div className="mt-0.5 text-xs text-rose-700">
                        {ru ? "Причина" : "Sabab"}: {s.deactivation_reason}
                      </div>
                    )}
                  </td>
                  <td className="py-3 pr-3 text-xs text-[var(--ink-muted)]">
                    {s.floor_number}-{ru ? "этаж" : "qavat"} · {s.zone_id}
                  </td>
                  <td className="py-3 pr-3 text-xs text-[var(--ink-muted)]">
                    {s.category_name_uz}
                  </td>
                  <td className="py-3 pr-3 text-xs text-[var(--ink)]">{s.working_hours}</td>
                  <td className="py-3">
                    <button
                      type="button"
                      onClick={() => void handleToggleClick(s)}
                      className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold ${
                        s.is_active
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {s.is_active ? (ru ? "Активен" : "Faol") : ru ? "Отключён" : "Nofaol"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Mandatory Deactivation Reason Modal */}
      {deactivatingStore && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <form
            onSubmit={confirmDeactivate}
            className="w-full max-w-md space-y-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl"
          >
            <h2 className="font-display text-3xl font-medium text-[var(--ink)]">
              {ru
                ? `Отключить «${deactivatingStore.name}»?`
                : `«${deactivatingStore.name}» ni nofaol qilish`}
            </h2>
            <p className="text-sm text-[var(--ink-muted)]">
              {ru
                ? "Выберите или введите причину — она сохранится в журнале аудита."
                : "Sababni tanlang yoki yozing — bu barcha adminlar va Audit jurnalida ko'rinadi."}
            </p>

            <div className="flex flex-wrap gap-1.5">
              {PRESET_REASONS.map((r) => {
                const label = ru ? r.ru : r.uz;
                const active = selectedPreset === r.uz;
                return (
                  <button
                    key={r.uz}
                    type="button"
                    onClick={() => {
                      setSelectedPreset(r.uz);
                      setReasonText(label);
                    }}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium ${
                      active
                        ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink)]"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setSelectedPreset("other");
                  setReasonText("");
                }}
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium ${
                  selectedPreset === "other"
                    ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink)]"
                }`}
              >
                {ru ? "Другое" : "Boshqa"}
              </button>
            </div>

            {selectedPreset === "other" && (
              <input
                required
                autoFocus
                value={reasonText}
                onChange={(e) => setReasonText(e.target.value)}
                placeholder={ru ? "Напишите причину..." : "Sababni yozing..."}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)]"
              />
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeactivatingStore(null)}
                className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-sm font-medium text-[var(--ink)]"
              >
                {ru ? "Отмена" : "Bekor qilish"}
              </button>
              <button
                type="submit"
                disabled={savingReason}
                className="cursor-pointer rounded-full bg-rose-700 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
              >
                {savingReason ? "..." : ru ? "Отключить" : "Nofaol qilish"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function PanelStoresPage() {
  return <PanelShell>{() => <StoresAdminBody />}</PanelShell>;
}

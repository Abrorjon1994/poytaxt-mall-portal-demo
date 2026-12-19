"use client";

import { useEffect, useState } from "react";
import { PanelShell } from "@/components/PanelShell";
import { getPanelStores, patchPanelStore, type PanelStoreRow } from "@/lib/panelApi";

function StoresAdminBody() {
  const [stores, setStores] = useState<PanelStoreRow[]>([]);
  const [floor, setFloor] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    getPanelStores()
      .then(setStores)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleActive = async (store: PanelStoreRow) => {
    const updated = await patchPanelStore(store.id, { is_active: !store.is_active });
    setStores((prev) =>
      prev.map((s) => (s.id === store.id ? { ...s, is_active: updated.is_active } : s))
    );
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
            Do&apos;konlar ({filtered.length})
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Barcha 3 qavatdagi do&apos;konlar holati va tezkor boshqaruvi.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Do'kon nomi..."
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs text-[var(--ink)]"
          />
          <select
            value={floor}
            onChange={(e) => setFloor(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--ink)]"
          >
            <option value="">Barcha qavatlar</option>
            <option value="1">1-qavat</option>
            <option value="2">2-qavat</option>
            <option value="3">3-qavat</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4">
        {loading ? (
          <div className="h-48 animate-pulse rounded-2xl bg-[var(--bg)]" />
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                <th className="py-2.5 pr-3">Do&apos;kon</th>
                <th className="py-2.5 pr-3">Qavat / Zona</th>
                <th className="py-2.5 pr-3">Kategoriya</th>
                <th className="py-2.5 pr-3">Ish vaqti</th>
                <th className="py-2.5">Holat</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id} className="border-b border-[var(--border)]/60">
                  <td className="py-2.5 pr-3 font-semibold text-[var(--ink)]">{s.name}</td>
                  <td className="py-2.5 pr-3 text-[var(--ink-muted)]">
                    {s.floor_number}-qavat · {s.zone_id}
                  </td>
                  <td className="py-2.5 pr-3 text-[var(--ink-muted)]">
                    {s.category_name_uz}
                  </td>
                  <td className="py-2.5 pr-3 text-[var(--ink)]">{s.working_hours}</td>
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() => void toggleActive(s)}
                      className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold ${
                        s.is_active
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {s.is_active ? "Faol" : "Nofaol"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default function PanelStoresPage() {
  return <PanelShell>{() => <StoresAdminBody />}</PanelShell>;
}

"use client";

import { useEffect, useState } from "react";
import { PanelShell } from "@/components/PanelShell";
import { getPanelUsers, roleLabelUz, type PanelUserRow } from "@/lib/panelApi";

function UsersAdminBody() {
  const [users, setUsers] = useState<PanelUserRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getPanelUsers()
      .then(setUsers)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-4xl font-medium text-[var(--ink)]">
          Foydalanuvchilar va rollar
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Superadmin, Kontent-menejer, Ijarachi va Analitik rollari ro&apos;yxati.
        </p>
      </div>

      <div className="overflow-x-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4">
        {loading ? (
          <div className="h-44 animate-pulse rounded-2xl bg-[var(--bg)]" />
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                <th className="py-2.5 pr-3">Username</th>
                <th className="py-2.5 pr-3">Ism</th>
                <th className="py-2.5 pr-3">Rol</th>
                <th className="py-2.5 pr-3">Biriktirilgan do&apos;kon</th>
                <th className="py-2.5">Holat</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-[var(--border)]/60">
                  <td className="py-2.5 pr-3 font-semibold text-[var(--ink)]">@{u.username}</td>
                  <td className="py-2.5 pr-3 text-[var(--ink)]">{u.full_name}</td>
                  <td className="py-2.5 pr-3">
                    <span className="rounded-full bg-[var(--copper-tint)] px-2.5 py-0.5 font-semibold text-[var(--copper)]">
                      {roleLabelUz(u.role)}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-[var(--ink-muted)]">{u.store_name || "—"}</td>
                  <td className="py-2.5 text-emerald-700 font-semibold">
                    {u.is_active ? "Faol" : "O'chiq"}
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

export default function PanelUsersPage() {
  return <PanelShell>{() => <UsersAdminBody />}</PanelShell>;
}

"use client";

import { useEffect, useState } from "react";
import { UserPlus } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { PanelShell } from "@/components/PanelShell";
import {
  createPanelUser,
  getPanelStores,
  getPanelUsers,
  patchPanelUser,
  roleLabel,
  type PanelStoreRow,
  type PanelUser,
  type PanelUserRow,
  type UserRole,
} from "@/lib/panelApi";

function UsersAdminBody({ currentUser }: { currentUser: PanelUser }) {
  const { lang } = useLanguage();
  const ru = lang === "ru";

  const [users, setUsers] = useState<PanelUserRow[]>([]);
  const [stores, setStores] = useState<PanelStoreRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("content_manager");
  const [storeId, setStoreId] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [u, s] = await Promise.all([getPanelUsers(), getPanelStores()]);
      setUsers(u);
      setStores(s);
      if (!storeId && s.length > 0) setStoreId(String(s[0].id));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await createPanelUser({
        username,
        full_name: fullName,
        password,
        role,
        store_id: role === "tenant" ? Number(storeId) : null,
      });
      setUsername("");
      setFullName("");
      setPassword("");
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : ru ? "Ошибка создания" : "Yaratishda xatolik");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (u: PanelUserRow) => {
    const protectedAdmin =
      (u.is_superuser || u.role === "superadmin") && !currentUser.is_superuser;
    if (u.id === currentUser.id || protectedAdmin) return;
    await patchPanelUser(u.id, { is_active: !u.is_active });
    await load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl font-medium text-[var(--ink)]">
            {ru ? "Пользователи и роли" : "Foydalanuvchilar va rollar"}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            {ru
              ? "Админ может добавлять новых пользователей и назначать роли."
              : "Admin yangi foydalanuvchilar qo'shishi va rol biriktirishi mumkin."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--copper)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--copper-hover)]"
        >
          <UserPlus className="h-4 w-4" />
          {ru ? "Добавить пользователя" : "Yangi foydalanuvchi"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 gap-3.5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:grid-cols-2"
        >
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)]">
              Username *
            </label>
            <input
              required
              autoComplete="off"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="manager_ali"
              className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)]">
              {ru ? "Имя" : "Ism"}
            </label>
            <input
              autoComplete="off"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ali Karimov"
              className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)]">
              {ru ? "Пароль (мин. 6 символов) *" : "Parol (kamida 6 belgi) *"}
            </label>
            <input
              required
              minLength={6}
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)]">
              {ru ? "Роль *" : "Rol *"}
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
            >
              <option value="content_manager">{roleLabel("content_manager", lang)}</option>
              <option value="tenant">{roleLabel("tenant", lang)}</option>
              <option value="analyst">{roleLabel("analyst", lang)}</option>
              {currentUser.is_superuser && (
                <option value="superadmin">{roleLabel("superadmin", lang)}</option>
              )}
            </select>
          </div>

          {role === "tenant" && (
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--ink-muted)]">
                {ru ? "Прикреплённый магазин *" : "Biriktirilgan do'kon *"}
              </label>
              <select
                value={storeId}
                onChange={(e) => setStoreId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
              >
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.floor_number}-{ru ? "этаж" : "qavat"})
                  </option>
                ))}
              </select>
            </div>
          )}

          {error && (
            <p className="sm:col-span-2 rounded-xl bg-[var(--copper-tint)] px-3 py-2 text-xs font-medium text-[var(--copper)]">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="cursor-pointer rounded-full bg-[var(--ink)] px-5 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              {saving ? "..." : ru ? "Создать" : "Saqlash"}
            </button>
            <button
              type="button"
              onClick={() => {
                setUsername("");
                setFullName("");
                setPassword("");
                setError("");
                setShowForm(false);
              }}
              className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--bg)] px-5 py-2 text-xs font-medium text-[var(--ink)] hover:border-[var(--copper-soft)]"
            >
              {ru ? "Отмена" : "Bekor qilish"}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4">
        {loading ? (
          <div className="h-44 animate-pulse rounded-2xl bg-[var(--bg)]" />
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                <th className="py-2.5 pr-3">Username</th>
                <th className="py-2.5 pr-3">{ru ? "Имя" : "Ism"}</th>
                <th className="py-2.5 pr-3">{ru ? "Роль" : "Rol"}</th>
                <th className="py-2.5 pr-3">{ru ? "Магазин" : "Biriktirilgan do'kon"}</th>
                <th className="py-2.5">{ru ? "Статус" : "Holat"}</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-[var(--border)]/60">
                  <td className="py-2.5 pr-3 font-semibold text-[var(--ink)]">@{u.username}</td>
                  <td className="py-2.5 pr-3 text-[var(--ink)]">{u.full_name}</td>
                  <td className="py-2.5 pr-3">
                    <span className="rounded-full bg-[var(--copper-tint)] px-2.5 py-0.5 font-semibold text-[var(--copper)]">
                      {roleLabel(u.role, lang)}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-[var(--ink-muted)]">{u.store_name || "—"}</td>
                  <td className="py-2.5">
                    {(() => {
                      const cannotToggle =
                        u.id === currentUser.id ||
                        ((u.is_superuser || u.role === "superadmin") &&
                          !currentUser.is_superuser);
                      return (
                        <button
                          type="button"
                          disabled={cannotToggle}
                          onClick={() => void toggleActive(u)}
                          className={`rounded-full px-3 py-0.5 text-[11px] font-semibold ${
                            cannotToggle ? "cursor-default opacity-70" : "cursor-pointer"
                          } ${
                            u.is_active
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {u.is_active ? (ru ? "Активен" : "Faol") : ru ? "Отключён" : "Nofaol"}
                        </button>
                      );
                    })()}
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
  return <PanelShell>{(user) => <UsersAdminBody currentUser={user} />}</PanelShell>;
}

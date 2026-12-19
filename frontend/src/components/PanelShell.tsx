"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  CheckSquare,
  LayoutDashboard,
  LogOut,
  ShoppingBag,
  Store,
  Tag,
  Users,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import {
  getCurrentUser,
  getSavedToken,
  logoutPanel,
  roleLabel,
  type PanelUser,
  type UserRole,
} from "@/lib/panelApi";

interface NavItem {
  href: string;
  labelUz: string;
  labelRu: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/panel",
    labelUz: "Umumiy",
    labelRu: "Обзор",
    icon: LayoutDashboard,
    roles: ["superadmin", "content_manager", "tenant", "analyst"],
  },
  {
    href: "/panel/analytics",
    labelUz: "Analitika",
    labelRu: "Аналитика",
    icon: BarChart3,
    roles: ["superadmin", "analyst"],
  },
  {
    href: "/panel/moderation",
    labelUz: "Moderatsiya",
    labelRu: "Модерация",
    icon: CheckSquare,
    roles: ["superadmin", "content_manager"],
  },
  {
    href: "/panel/stores",
    labelUz: "Do'konlar",
    labelRu: "Магазины",
    icon: ShoppingBag,
    roles: ["superadmin", "content_manager"],
  },
  {
    href: "/panel/promos",
    labelUz: "Aksiyalar",
    labelRu: "Акции",
    icon: Tag,
    roles: ["superadmin", "content_manager"],
  },
  {
    href: "/panel/my-store",
    labelUz: "Mening do'konim",
    labelRu: "Мой магазин",
    icon: Store,
    roles: ["tenant"],
  },
  {
    href: "/panel/users",
    labelUz: "Foydalanuvchilar",
    labelRu: "Пользователи",
    icon: Users,
    roles: ["superadmin"],
  },
];

export function PanelShell({
  children,
}: {
  children: (user: PanelUser) => React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { lang } = useLanguage();
  const [user, setUser] = useState<PanelUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getSavedToken()) {
      router.replace("/panel/login");
      return;
    }
    getCurrentUser()
      .then(setUser)
      .catch(() => {
        router.replace("/panel/login");
      })
      .finally(() => setLoading(false));
  }, [router]);

  const handleLogout = async () => {
    await logoutPanel();
    router.replace("/panel/login");
  };

  if (loading || !user) {
    return (
      <div className="space-y-4">
        <div className="h-14 animate-pulse rounded-2xl bg-[var(--surface)]" />
        <div className="h-72 animate-pulse rounded-3xl bg-[var(--surface)]" />
      </div>
    );
  }

  const allowedNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      <aside className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 lg:sticky lg:top-20 lg:col-span-3">
        <div className="border-b border-[var(--border)] pb-4">
          <span className="inline-flex rounded-full bg-[var(--copper-tint)] px-3 py-1 text-xs font-semibold text-[var(--copper)]">
            {roleLabel(user.role, lang)}
          </span>
          <div className="mt-2 truncate text-base font-semibold text-[var(--ink)]">
            {user.full_name}
          </div>
          <div className="truncate text-xs text-[var(--ink-muted)]">
            @{user.username}
            {user.store ? ` · ${user.store.name}` : ""}
          </div>
        </div>

        <nav className="mt-3 flex flex-wrap gap-1 lg:flex-col" aria-label="Panel navigation">
          {allowedNav.map(({ href, labelUz, labelRu, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[var(--ink)] text-white"
                    : "text-[var(--ink-muted)] hover:bg-[var(--bg)] hover:text-[var(--ink)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                <span>{lang === "ru" ? labelRu : labelUz}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-4 border-t border-[var(--border)] pt-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--copper-soft)] hover:text-[var(--copper)]"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.8} />
            {lang === "ru" ? "Выйти" : "Chiqish"}
          </button>
        </div>
      </aside>

      <div className="min-w-0 lg:col-span-9">{children(user)}</div>
    </div>
  );
}

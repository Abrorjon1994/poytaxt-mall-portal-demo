"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  CheckSquare,
  ExternalLink,
  Inbox,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  Package,
  Settings,
  ShoppingBag,
  Store,
  Tag,
  Users,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import {
  getCurrentUser,
  getPanelOverview,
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
  badgeKey?: "pending_moderation" | "unread_requests" | "new_orders";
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
    badgeKey: "pending_moderation",
  },
  {
    href: "/panel/orders",
    labelUz: "Buyurtmalar",
    labelRu: "Заказы",
    icon: ShoppingBag,
    roles: ["superadmin", "content_manager", "tenant"],
    badgeKey: "new_orders",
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
    href: "/panel/my-products",
    labelUz: "Mahsulotlarim",
    labelRu: "Мои товары",
    icon: Package,
    roles: ["tenant"],
  },
  {
    href: "/panel/my-requests",
    labelUz: "So'rovlarim",
    labelRu: "Мои заявки",
    icon: Inbox,
    roles: ["tenant"],
    badgeKey: "unread_requests",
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
  const { lang, setLang } = useLanguage();
  const ru = lang === "ru";

  const [user, setUser] = useState<PanelUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [badges, setBadges] = useState<{
    pending_moderation: number;
    unread_requests: number;
    new_orders: number;
  }>({ pending_moderation: 0, unread_requests: 0, new_orders: 0 });

  const refreshBadges = useCallback(() => {
    getPanelOverview()
      .then((ov) => {
        setBadges({
          pending_moderation: Number(ov.pending_moderation || 0),
          unread_requests: Number(ov.unread_requests || 0),
          new_orders: Number(ov.new_orders || 0),
        });
      })
      .catch(() => {
        // ignore badge error
      });
  }, []);

  useEffect(() => {
    if (!getSavedToken()) {
      router.replace("/panel/login");
      return;
    }
    getCurrentUser()
      .then((u) => {
        setUser(u);
        refreshBadges();
      })
      .catch(() => {
        router.replace("/panel/login");
      })
      .finally(() => setLoading(false));
  }, [router, refreshBadges]);

  useEffect(() => {
    const handler = () => refreshBadges();
    window.addEventListener("poytaxt:badges-refresh", handler);
    return () => window.removeEventListener("poytaxt:badges-refresh", handler);
  }, [refreshBadges]);

  const handleLogout = async () => {
    await logoutPanel();
    router.replace("/panel/login");
  };

  if (loading || !user) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 p-6">
        <div className="h-14 animate-pulse rounded-2xl bg-[var(--surface)]" />
        <div className="h-72 animate-pulse rounded-3xl bg-[var(--surface)]" />
      </div>
    );
  }

  const allowedNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const initial = (user.full_name || user.username || "U").charAt(0).toUpperCase();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] lg:flex-row">
      <aside className="flex flex-col justify-between border-b border-[var(--border)] bg-[var(--surface)] p-4 lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div>
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-4">
            <div className="leading-none">
              <div className="font-display text-2xl font-semibold tracking-[0.16em] text-[var(--ink)]">
                POYTAXT
              </div>
              <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--copper)]">
                {roleLabel(user.role, lang)}
              </div>
            </div>

            <div className="flex rounded-full border border-[var(--border)] bg-[var(--bg)] p-0.5">
              <button
                type="button"
                onClick={() => setLang("uz")}
                className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  lang === "uz" ? "bg-[var(--ink)] text-white" : "text-[var(--ink-muted)]"
                }`}
              >
                UZ
              </button>
              <button
                type="button"
                onClick={() => setLang("ru")}
                className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  lang === "ru" ? "bg-[var(--ink)] text-white" : "text-[var(--ink-muted)]"
                }`}
              >
                RU
              </button>
            </div>
          </div>

          <nav className="mt-4 flex flex-wrap gap-1 lg:flex-col" aria-label="Panel navigation">
            {allowedNav.map(({ href, labelUz, labelRu, icon: Icon, badgeKey }) => {
              const active = pathname === href;
              const badgeCount = badgeKey ? badges[badgeKey] : 0;
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[var(--ink)] text-white"
                      : "text-[var(--ink-muted)] hover:bg-[var(--bg)] hover:text-[var(--ink)]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                    <span>{ru ? labelRu : labelUz}</span>
                  </span>
                  {badgeCount > 0 && (
                    <span
                      className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                        active
                          ? "bg-[var(--copper)] text-white"
                          : "bg-[var(--copper)] text-white"
                      }`}
                    >
                      {badgeCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Profile Menu (Popover with Settings & Sign Out) */}
        <div className="relative mt-4 border-t border-[var(--border)] pt-3">
          {menuOpen && (
            <div className="absolute bottom-16 left-0 right-0 z-30 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-lg">
              <div className="border-b border-[var(--border)] px-3 py-2">
                <div className="truncate text-sm font-semibold text-[var(--ink)]">
                  {user.full_name}
                </div>
                <div className="truncate text-xs text-[var(--ink-muted)]">
                  {user.email || `@${user.username}`}
                </div>
              </div>
              <div className="mt-1 space-y-0.5">
                <Link
                  href="/panel/settings"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[var(--ink)] hover:bg-[var(--bg)]"
                >
                  <Settings className="h-4 w-4 text-[var(--ink-muted)]" strokeWidth={1.7} />
                  <span>{ru ? "Настройки" : "Sozlamalar"}</span>
                </Link>
                <Link
                  href="/"
                  target="_blank"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[var(--ink)] hover:bg-[var(--bg)]"
                >
                  <ExternalLink className="h-4 w-4 text-[var(--ink-muted)]" strokeWidth={1.7} />
                  <span>{ru ? "Открыть сайт" : "Saytni ko'rish"}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.8} />
                  <span>{ru ? "Выйти" : "Chiqish"}</span>
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-2xl p-2 text-left transition-colors hover:bg-[var(--bg)]"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--copper-soft)] bg-[var(--copper-tint)] text-sm font-semibold text-[var(--copper)]">
                {initial}
              </span>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-[var(--ink)]">
                  {user.full_name}
                </div>
                <div className="truncate text-xs text-[var(--ink-muted)]">
                  {user.email || `@${user.username}`}
                </div>
              </div>
            </div>
            <MoreHorizontal className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-5xl">{children(user)}</div>
      </main>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Map, ShoppingBag, Tag } from "lucide-react";
import { useLanguage } from "./LanguageProvider";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { t } = useLanguage();

  const items = [
    { href: "/", label: t.navHome, icon: Home },
    { href: "/stores", label: t.navStores, icon: ShoppingBag },
    { href: "/map", label: t.navMap, icon: Map },
    { href: "/promos", label: t.navPromos, icon: Tag },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <nav
      aria-label="Mobile navigation"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm md:hidden"
    >
      <div className="grid grid-cols-4">
        {items.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex min-w-0 flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                active
                  ? "text-[var(--copper)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" strokeWidth={active ? 2 : 1.6} />
              <span className="truncate">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

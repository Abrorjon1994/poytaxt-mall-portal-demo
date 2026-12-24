"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart";
import { useLanguage } from "./LanguageProvider";

export function SiteHeader() {
  const pathname = usePathname();
  const { lang, setLang, t } = useLanguage();
  const { totalCount } = useCart();
  const prevCountRef = useRef(totalCount);
  const [pop, setPop] = useState(false);

  useEffect(() => {
    if (totalCount > prevCountRef.current) {
      setPop(true);
      const timer = window.setTimeout(() => setPop(false), 400);
      prevCountRef.current = totalCount;
      return () => window.clearTimeout(timer);
    }
    prevCountRef.current = totalCount;
  }, [totalCount]);

  const navItems = [
    { href: "/", label: t.navHome },
    { href: "/stores", label: t.navStores },
    { href: "/products", label: lang === "ru" ? "Товары" : "Mahsulotlar" },
    { href: "/map", label: t.navMap },
    { href: "/promos", label: t.navPromos },
    { href: "/events", label: lang === "ru" ? "События" : "Tadbirlar" },
    { href: "/about", label: t.navAbout },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="min-w-0 shrink-0 leading-none">
          <div className="font-display text-2xl font-semibold tracking-[0.18em] text-[var(--ink)]">
            POYTAXT
          </div>
          <div className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--ink-muted)]">
            {t.brandSubtitle}
          </div>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 md:flex"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                isActive(item.href)
                  ? "bg-[var(--copper-tint)] text-[var(--copper)]"
                  : "text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/cart"
            aria-label={lang === "ru" ? "Корзина" : "Savat"}
            className={`relative flex h-9 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--ink)] transition-all hover:border-[var(--copper-soft)] active:scale-95 ${
              pop ? "animate-cart-pop border-[var(--copper)] bg-[var(--copper-tint)]" : ""
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[var(--copper)]" strokeWidth={1.9} />
            <span className="tabular-nums">{totalCount}</span>
          </Link>

          <div
            className="flex shrink-0 items-center rounded-full border border-[var(--border)] bg-[var(--bg)] p-0.5"
            role="group"
            aria-label="Language"
          >
          <button
            type="button"
            onClick={() => setLang("uz")}
            aria-pressed={lang === "uz"}
            className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              lang === "uz"
                ? "bg-[var(--ink)] text-white"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            UZ
          </button>
          <button
            type="button"
            onClick={() => setLang("ru")}
            aria-pressed={lang === "ru"}
            className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              lang === "ru"
                ? "bg-[var(--ink)] text-white"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            RU
          </button>
          </div>
        </div>
      </div>
    </header>
  );
}

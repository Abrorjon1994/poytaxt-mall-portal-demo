"use client";

import Link from "next/link";
import { useLanguage } from "./LanguageProvider";

export function SiteFooter() {
  const { t } = useLanguage();

  return (
    <footer className="mt-12 border-t border-[var(--border)] bg-[var(--surface)] pb-24 md:pb-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="font-display text-xl font-semibold tracking-[0.18em] text-[var(--ink)]">
            POYTAXT
          </div>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            {t.hoursLabel}: {t.hoursRange}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">{t.footerNote}</p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-[var(--ink-muted)]">
          <Link href="/stores" className="hover:text-[var(--copper)]">
            {t.navStores}
          </Link>
          <Link href="/map" className="hover:text-[var(--copper)]">
            {t.navMap}
          </Link>
          <Link href="/promos" className="hover:text-[var(--copper)]">
            {t.navPromos}
          </Link>
          <Link href="/qr" className="hover:text-[var(--copper)]">
            {t.qrDemoLink}
          </Link>
          <Link href="/about" className="hover:text-[var(--copper)]">
            {t.navAbout}
          </Link>
          <Link href="/panel" className="font-semibold text-[var(--copper)] hover:underline">
            Kabinet
          </Link>
        </div>
      </div>
    </footer>
  );
}

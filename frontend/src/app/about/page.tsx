"use client";

import { Clock, MapPin, Phone, ShieldCheck } from "lucide-react";
import { FeedbackForm } from "@/components/FeedbackForm";
import { useLanguage } from "@/components/LanguageProvider";

export default function AboutPage() {
  const { t } = useLanguage();

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10">
        <h1 className="font-display text-4xl font-medium text-[var(--ink)] sm:text-5xl">
          {t.aboutTitle}
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
          {t.aboutIntro}
        </p>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <MapPin className="h-5 w-5 text-[var(--copper)]" strokeWidth={1.7} />
          <h2 className="mt-3 text-sm font-semibold text-[var(--ink)]">
            {t.addressTitle}
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">{t.addressValue}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <Clock className="h-5 w-5 text-[var(--copper)]" strokeWidth={1.7} />
          <h2 className="mt-3 text-sm font-semibold text-[var(--ink)]">
            {t.hoursTitle}
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">{t.hoursValue}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <Phone className="h-5 w-5 text-[var(--copper)]" strokeWidth={1.7} />
          <h2 className="mt-3 text-sm font-semibold text-[var(--ink)]">
            {t.contactsTitle}
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">{t.contactsValue}</p>
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--copper)]" strokeWidth={1.7} />
          <div>
            <h2 className="text-sm font-semibold text-[var(--ink)]">
              {t.privacyTitle}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-[var(--ink-muted)]">
              {t.privacyText}
            </p>
          </div>
        </div>
      </section>
      <FeedbackForm />
    </div>
  );
}

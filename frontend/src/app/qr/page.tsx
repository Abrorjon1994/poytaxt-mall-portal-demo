"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { ArrowLeft, ExternalLink, QrCode } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

interface QrSpot {
  id: string;
  floor: number;
  from: string;
  titleUz: string;
  titleRu: string;
  placeUz: string;
  placeRu: string;
}

const QR_SPOTS: QrSpot[] = [
  {
    id: "f1-entrance",
    floor: 1,
    from: "entrance",
    titleUz: "1-qavat · Asosiy kirish",
    titleRu: "1-й этаж · Главный вход",
    placeUz: "Kirish vestibyulidagi info-stend yonida",
    placeRu: "У инфо-стенда в главном вестибюле",
  },
  {
    id: "f1-lift-w",
    floor: 1,
    from: "lift-w",
    titleUz: "1-qavat · Lift 1",
    titleRu: "1-й этаж · Лифт 1",
    placeUz: "G'arbiy qanot lift eshigi yonidagi devorda",
    placeRu: "На стене рядом с западным лифтом",
  },
  {
    id: "f2-lift-e",
    floor: 2,
    from: "lift-e",
    titleUz: "2-qavat · Lift 2",
    titleRu: "2-й этаж · Лифт 2",
    placeUz: "Sharqiy qanot lift xolli",
    placeRu: "Холл восточного лифта",
  },
  {
    id: "f2-escalator",
    floor: 2,
    from: "escalator",
    titleUz: "2-qavat · Eskalator",
    titleRu: "2-й этаж · Эскалатор",
    placeUz: "Atrium chetidagi eskalator chiqish joyida",
    placeRu: "У выхода с эскалатора рядом с атриумом",
  },
  {
    id: "f3-lift-w",
    floor: 3,
    from: "lift-w",
    titleUz: "3-qavat · Lift 1",
    titleRu: "3-й этаж · Лифт 1",
    placeUz: "Restoranlar va kinoteatr qavati kirishida",
    placeRu: "У входа на этаж ресторанов и кино",
  },
  {
    id: "f3-escalator",
    floor: 3,
    from: "escalator",
    titleUz: "3-qavat · Eskalator",
    titleRu: "3-й этаж · Эскалатор",
    placeUz: "3-qavat eskalatoridan chiqish nuqtasida",
    placeRu: "На выходе с эскалатора 3-го этажа",
  },
];

function QrCard({ spot, origin }: { spot: QrSpot; origin: string }) {
  const { lang, t } = useLanguage();
  const [dataUrl, setDataUrl] = useState<string>("");

  const href = `/map?floor=${spot.floor}&from=${encodeURIComponent(spot.from)}`;
  const fullUrl = origin ? `${origin}${href}` : href;

  useEffect(() => {
    QRCode.toDataURL(fullUrl, {
      width: 220,
      margin: 1,
      color: {
        dark: "#1A212F",
        light: "#FFFFFF",
      },
    })
      .then(setDataUrl)
      .catch(() => setDataUrl(""));
  }, [fullUrl]);

  return (
    <article className="flex flex-col justify-between rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--copper-tint)] px-3 py-1 text-xs font-semibold text-[var(--copper)]">
            <QrCode className="h-3.5 w-3.5" strokeWidth={1.8} />
            {spot.floor}-{t.floorSuffix}
          </span>
          <span className="text-[11px] font-medium text-[var(--ink-muted)]">
            {t.qrScanHint}
          </span>
        </div>

        <h2 className="mt-3 font-display text-2xl font-medium text-[var(--ink)]">
          {lang === "ru" ? spot.titleRu : spot.titleUz}
        </h2>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          {lang === "ru" ? spot.placeRu : spot.placeUz}
        </p>

        <div className="mt-4 flex justify-center rounded-2xl border border-[var(--border)] bg-white p-4">
          {dataUrl ? (
            <img
              src={dataUrl}
              alt={lang === "ru" ? spot.titleRu : spot.titleUz}
              className="h-44 w-44"
            />
          ) : (
            <div className="h-44 w-44 animate-pulse rounded-xl bg-[var(--bg)]" />
          )}
        </div>

        <p className="mt-3 truncate rounded-lg bg-[var(--bg)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--ink-muted)]">
          {href}
        </p>
      </div>

      <Link
        href={href}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
      >
        <span>{t.qrTryButton}</span>
        <ExternalLink className="h-4 w-4" strokeWidth={1.8} />
      </Link>
    </article>
  );
}

export default function QrDemoPage() {
  const { t } = useLanguage();
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  return (
    <div className="space-y-6">
      <Link
        href="/map"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--copper)]"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.7} />
        {t.mapStageTitle}
      </Link>

      <div>
        <span className="inline-flex items-center rounded-full bg-[var(--copper-tint)] px-3 py-1 text-xs font-semibold text-[var(--copper)]">
          {t.qrPageBadge}
        </span>
        <h1 className="mt-2 font-display text-4xl font-medium text-[var(--ink)] sm:text-5xl">
          {t.qrPageTitle}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
          {t.qrPageDesc}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {QR_SPOTS.map((spot) => (
          <QrCard key={spot.id} spot={spot} origin={origin} />
        ))}
      </div>
    </div>
  );
}

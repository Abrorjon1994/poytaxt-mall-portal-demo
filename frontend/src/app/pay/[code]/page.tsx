"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckCircle2, CreditCard, ShieldAlert, XCircle } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { demoPaymentAction, trackOrder, type OrderView } from "@/lib/api";

export default function DemoPaymentPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const code = (params?.code || "").toUpperCase();
  const { lang } = useLanguage();
  const ru = lang === "ru";

  const [order, setOrder] = useState<OrderView | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [resultMsg, setResultMsg] = useState("");
  const [resultType, setResultType] = useState<"ok" | "fail" | "cancel" | "">("");

  useEffect(() => {
    if (!code) return;
    trackOrder(code)
      .then(setOrder)
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [code]);

  const handleAction = async (action: "confirm" | "fail" | "cancel") => {
    if (!order) return;
    setBusy(true);
    setResultMsg("");
    try {
      const res = await demoPaymentAction(order.code, action);
      setOrder(res.order);
      if (action === "confirm") {
        setResultType("ok");
        setResultMsg(
          ru
            ? "Оплата успешно подтверждена (DEMO)!"
            : "To'lov muvaffaqiyatli tasdiqlandi (DEMO)!"
        );
      } else if (action === "fail") {
        setResultType("fail");
        setResultMsg(
          ru
            ? "Платёж отклонён (симуляция ошибки банка). Можно повторить."
            : "To'lov rad etildi (demo xatolik). Qayta urinishingiz mumkin."
        );
      } else {
        setResultType("cancel");
        setResultMsg(
          ru
            ? "Оплата отменена. Заказ остался неоплаченным."
            : "To'lov bekor qilindi. Buyurtma to'lanmagan holatda qoldi."
        );
      }
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="mx-auto h-80 max-w-md animate-pulse rounded-3xl bg-[var(--surface)]" />;
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
        <p className="font-display text-2xl">{ru ? "Заказ не найден" : "Buyurtma topilmadi"}</p>
        <Link href="/cart" className="mt-4 inline-block text-sm font-semibold text-[var(--copper)]">
          ← {ru ? "В корзину" : "Savatga qaytish"}
        </Link>
      </div>
    );
  }

  const isPayme = order.payment_method === "payme_demo";
  const providerName = isPayme ? "Payme (Demo)" : "Click (Demo)";

  return (
    <div className="mx-auto max-w-md space-y-5">
      {/* Honest Demo Sandbox Banner */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          {ru
            ? "DEMO РЕЖИМ (Sandbox): реальные деньги не списываются. Используется для демонстрации платёжной архитектуры."
            : "DEMO REJIM (Sandbox): haqiqiy pul yechilmaydi. Bu real Click/Payme to'lov arxitekturasining sinov ko'rinishidir."}
        </p>
      </div>

      <section className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
        <div
          className={`p-6 text-white ${
            isPayme ? "bg-[#00B8B0]" : "bg-[#0088FF]"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-lg font-bold tracking-wide">{providerName}</span>
            <CreditCard className="h-5 w-5 opacity-85" />
          </div>
          <p className="mt-4 text-xs opacity-85">POYTAXT MALL · #{order.code}</p>
          <p className="mt-1 text-3xl font-bold tabular-nums">
            {order.total_uzs.toLocaleString("ru-RU")} {ru ? "сум" : "so'm"}
          </p>
        </div>

        <div className="space-y-4 p-6">
          {/* Demo Card Display */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              {ru ? "Тестовая карта" : "Sinov kartasi"}
            </p>
            <p className="mt-1 font-mono text-base font-semibold tracking-widest text-[var(--ink)]">
              8600 **** **** 0000
            </p>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              {order.store.name} · {order.customer_name}
            </p>
          </div>

          {resultMsg && (
            <div
              className={`flex items-start gap-2 rounded-2xl p-3.5 text-xs font-medium ${
                resultType === "ok"
                  ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border border-rose-200 bg-rose-50 text-rose-900"
              }`}
            >
              {resultType === "ok" ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              )}
              <span>{resultMsg}</span>
            </div>
          )}

          {order.payment_status === "paid_demo" ? (
            <button
              type="button"
              onClick={() => router.push(`/orders/track?code=${encodeURIComponent(order.code)}`)}
              className="w-full cursor-pointer rounded-full bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              {ru ? "Перейти к заказу" : "Buyurtma holatini ko'rish"}
            </button>
          ) : (
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleAction("confirm")}
                className="w-full cursor-pointer rounded-full bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {ru ? "Подтвердить оплату (Успех)" : "To'lovni tasdiqlash (Muvaffaqiyat)"}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleAction("fail")}
                  className="cursor-pointer rounded-full border border-rose-200 bg-rose-50 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                >
                  {ru ? "Ошибка банка" : "Xato (rad etish)"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleAction("cancel")}
                  className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--bg)] py-2.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)] disabled:opacity-50"
                >
                  {ru ? "Отмена" : "Bekor qilish"}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import {
  createOrders,
  type OrderCreatePayload,
  type OrderView,
} from "@/lib/api";
import { useCart } from "@/lib/cart";
import { pickText } from "@/lib/i18n";

const DELIVERY_FEE = 25000;

export default function CartPage() {
  const { lang, t } = useLanguage();
  const ru = lang === "ru";
  const { items, updateQty, removeItem, clearCart, subtotalUzs } = useCart();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [fulfillment, setFulfillment] = useState<"pickup" | "delivery">("pickup");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] =
    useState<OrderCreatePayload["payment_method"]>("on_pickup");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdOrders, setCreatedOrders] = useState<OrderView[]>([]);

  // Count distinct stores so we can show the smart auto-split hint
  const uniqueStoreNames = Array.from(new Set(items.map((it) => it.storeName)));
  const deliveryTotal = fulfillment === "delivery" ? DELIVERY_FEE * uniqueStoreNames.length : 0;
  const grandTotal = subtotalUzs + deliveryTotal;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (items.length === 0) return;

    setSubmitting(true);
    try {
      const res = await createOrders({
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        fulfillment_type: fulfillment,
        delivery_address: fulfillment === "delivery" ? address.trim() : "",
        note: note.trim(),
        payment_method: paymentMethod,
        items: items.map((it) => ({
          product_id: it.productId,
          variant_id: it.variantId ?? null,
          quantity: it.quantity,
        })),
      });
      setCreatedOrders(res.orders);
      clearCart();
    } catch {
      setError(
        ru
          ? "Не удалось оформить заказ. Проверьте имя, телефон и наличие товаров."
          : "Buyurtma berib bo'lmadi. Ism, telefon va mahsulot mavjudligini tekshiring."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrders.length > 0) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50/90 p-6 text-center sm:p-8">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h1 className="mt-3 font-display text-3xl font-medium text-emerald-950 sm:text-4xl">
            {ru ? "Заказ оформлен!" : "Buyurtmangiz qabul qilindi!"}
          </h1>
          <p className="mt-2 text-sm text-emerald-900/80">
            {ru
              ? "Сохраните код заказа — по нему можно отслеживать статус на сайте и в Telegram боте."
              : "Buyurtma kodini saqlab qo'ying — saytda va Telegram botda shu kod bilan holatini ko'rasiz."}
          </p>
        </div>

        <div className="space-y-4">
          {createdOrders.map((ord) => (
            <article
              key={ord.id}
              className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-[var(--ink-muted)]">
                    {ord.store.name} · {ord.store.floor_number}-{t.floorSuffix}
                  </p>
                  <p className="mt-0.5 text-2xl font-bold tabular-nums text-[var(--ink)]">
                    #{ord.code}
                  </p>
                </div>
                <span className="rounded-full bg-[var(--copper-tint)] px-3 py-1 text-xs font-semibold text-[var(--copper)]">
                  {ord.payment_status === "paid_demo"
                    ? ru
                      ? "Оплачено (Demo)"
                      : "To'landi (Demo)"
                    : ru
                    ? "Оплата при получении"
                    : "Joyida to'lash"}
                </span>
              </div>

              <div className="mt-3 space-y-1 border-t border-[var(--border)] pt-3 text-sm text-[var(--ink-muted)]">
                {ord.items.map((it) => (
                  <div key={it.id} className="flex justify-between gap-2">
                    <span>
                      {ru ? it.product_name_ru : it.product_name_uz} × {it.quantity}
                    </span>
                    <span className="tabular-nums font-medium text-[var(--ink)]">
                      {it.line_total_uzs.toLocaleString("ru-RU")} {ru ? "сум" : "so'm"}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
                <div className="text-sm font-semibold tabular-nums text-[var(--ink)]">
                  {ru ? "Итого:" : "Jami:"}{" "}
                  <span className="text-[var(--copper)]">
                    {ord.total_uzs.toLocaleString("ru-RU")} {ru ? "сум" : "so'm"}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {(ord.payment_method === "click_demo" || ord.payment_method === "payme_demo") &&
                    ord.payment_status !== "paid_demo" && (
                      <Link
                        href={`/pay/${encodeURIComponent(ord.code)}`}
                        className="rounded-full bg-[#0088FF] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                      >
                        {ord.payment_method === "payme_demo" ? "Payme (Demo)" : "Click (Demo)"} →
                      </Link>
                    )}
                  <Link
                    href={`/orders/track?code=${encodeURIComponent(ord.code)}`}
                    className="rounded-full bg-[var(--ink)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                  >
                    {ru ? "Отследить заказ" : "Holatini kuzatish"}
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="text-center">
          <Link
            href="/products"
            className="text-sm font-semibold text-[var(--copper)] hover:underline"
          >
            ← {ru ? "Вернуться к товарам" : "Mahsulotlarga qaytish"}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl font-medium text-[var(--ink)] sm:text-5xl">
            {ru ? "Корзина и оформление" : "Savat va buyurtma"}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            {ru
              ? "Быстрый заказ без регистрации — только имя и телефон."
              : "Ro'yxatdan o'tishsiz tez buyurtma — faqat ism va telefon raqam."}
          </p>
        </div>
        <Link
          href="/orders/track"
          className="text-xs font-semibold text-[var(--copper)] hover:underline"
        >
          {ru ? "Уже есть код? Проверить статус →" : "Kodingiz bormi? Holatini tekshirish →"}
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-12 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-[var(--ink-muted)]" strokeWidth={1.4} />
          <p className="mt-3 font-display text-2xl font-medium text-[var(--ink)]">
            {ru ? "Корзина пока пуста" : "Savat hozircha bo'sh"}
          </p>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            {ru
              ? "Выберите понравившиеся товары в каталоге."
              : "Katalogdan yoqqan mahsulotlaringizni savatga qo'shing."}
          </p>
          <Link
            href="/products"
            className="mt-5 inline-flex rounded-full bg-[var(--copper)] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[var(--copper-hover)]"
          >
            {ru ? "Открыть товары" : "Mahsulotlarga o'tish"}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Items */}
          <div className="space-y-3 lg:col-span-7">
            {uniqueStoreNames.length > 1 && (
              <div className="rounded-2xl border border-[var(--copper-soft)] bg-[var(--copper-tint)] px-4 py-3 text-xs text-[var(--ink)]">
                {ru
                  ? `В корзине товары из ${uniqueStoreNames.length} магазинов — заказ автоматически разделится по магазинам (${uniqueStoreNames.join(", ")}).`
                  : `Savatda ${uniqueStoreNames.length} ta do'kon mahsuloti bor — buyurtma avtomatik alohida kodlar bilan ajratiladi (${uniqueStoreNames.join(", ")}).`}
              </div>
            )}

            {items.map((it) => (
              <article
                key={`${it.productId}-${it.variantId ?? "base"}`}
                className="flex items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5"
              >
                <img
                  src={it.imageUrl}
                  alt={pickText(lang, it.nameUz, it.nameRu)}
                  className="h-20 w-20 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[var(--ink-muted)]">
                    {it.storeName} · {it.floorNumber}-{t.floorSuffix}
                    {it.variantLabelUz ? ` · ${ru ? it.variantLabelRu || it.variantLabelUz : it.variantLabelUz}` : ""}
                  </p>
                  <h2 className="truncate text-sm font-semibold text-[var(--ink)]">
                    {pickText(lang, it.nameUz, it.nameRu)}
                  </h2>
                  <p className="mt-1 text-sm font-semibold tabular-nums text-[var(--copper)]">
                    {(it.priceUzs * it.quantity).toLocaleString("ru-RU")}{" "}
                    <span className="text-xs font-medium text-[var(--ink-muted)]">
                      {ru ? "сум" : "so'm"}
                    </span>
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateQty(it.productId, it.quantity - 1, it.variantId)}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--copper)]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-6 text-center text-sm font-semibold tabular-nums">
                    {it.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQty(it.productId, it.quantity + 1, it.variantId)}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--copper)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(it.productId, it.variantId)}
                    aria-label="Remove"
                    className="ml-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Guest Checkout Form */}
          <form
            onSubmit={handleCheckout}
            className="space-y-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 lg:col-span-5"
          >
            <h2 className="font-display text-2xl font-medium text-[var(--ink)]">
              {ru ? "Оформление" : "Buyurtmani rasmiylashtirish"}
            </h2>

            {/* Fulfillment */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFulfillment("pickup")}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                  fulfillment === "pickup"
                    ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink)]"
                }`}
              >
                <Store className="h-3.5 w-3.5" />
                {ru ? "Самовывоз (0)" : "Olib ketish (0)"}
              </button>
              <button
                type="button"
                onClick={() => setFulfillment("delivery")}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                  fulfillment === "delivery"
                    ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink)]"
                }`}
              >
                <Truck className="h-3.5 w-3.5" />
                {ru ? "Доставка" : "Yetkazib berish"}
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                  {ru ? "Ваше имя *" : "Ismingiz *"}
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={ru ? "Например: Али" : "Masalan: Ali"}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm focus:border-[var(--copper)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                  {ru ? "Телефон *" : "Telefon raqam *"}
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+998 90 123 45 67"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm focus:border-[var(--copper)] focus:outline-none"
                />
              </div>
              {fulfillment === "delivery" && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                    {ru ? "Адрес доставки *" : "Yetkazib berish manzili *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={ru ? "г. Ташкент, район, улица..." : "Toshkent sh., tuman, ko'cha..."}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm focus:border-[var(--copper)] focus:outline-none"
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                  {ru ? "Комментарий (размер, цвет...)" : "Izoh (o'lcham, rang...)"}
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={ru ? "Например: размер 42" : "Masalan: 42-o'lcham"}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm focus:border-[var(--copper)] focus:outline-none"
                />
              </div>
            </div>

            {/* Payment method (including Click / Payme Demo sandbox) */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--ink-muted)]">
                {ru ? "Способ оплаты" : "To'lov usuli"}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: "on_pickup", label: ru ? "На месте" : "Joyida" },
                  { key: "click_demo", label: "Click (Demo)" },
                  { key: "payme_demo", label: "Payme (Demo)" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() =>
                      setPaymentMethod(opt.key as OrderCreatePayload["payment_method"])
                    }
                    className={`cursor-pointer rounded-xl border px-2 py-2 text-[11px] font-semibold transition-colors ${
                      paymentMethod === opt.key
                        ? "border-[var(--copper)] bg-[var(--copper-tint)] text-[var(--copper)]"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 border-t border-[var(--border)] pt-3 text-sm">
              <div className="flex justify-between text-[var(--ink-muted)]">
                <span>{ru ? "Товары" : "Mahsulotlar"}</span>
                <span className="tabular-nums font-medium text-[var(--ink)]">
                  {subtotalUzs.toLocaleString("ru-RU")} {ru ? "сум" : "so'm"}
                </span>
              </div>
              {deliveryTotal > 0 && (
                <div className="flex justify-between text-[var(--ink-muted)]">
                  <span>{ru ? "Доставка (демо)" : "Yetkazib berish (demo)"}</span>
                  <span className="tabular-nums font-medium text-[var(--ink)]">
                    {deliveryTotal.toLocaleString("ru-RU")} {ru ? "сум" : "so'm"}
                  </span>
                </div>
              )}
              <div className="flex justify-between pt-1 text-base font-bold text-[var(--ink)]">
                <span>{ru ? "Итого" : "Jami"}</span>
                <span className="tabular-nums text-[var(--copper)]">
                  {grandTotal.toLocaleString("ru-RU")} {ru ? "сум" : "so'm"}
                </span>
              </div>
            </div>

            {error && <p className="text-xs font-medium text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full cursor-pointer rounded-full bg-[var(--copper)] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--copper-hover)] disabled:opacity-60"
            >
              {submitting
                ? ru
                  ? "Оформление..."
                  : "Yuborilmoqda..."
                : fulfillment === "pickup"
                ? ru
                  ? "Забронировать (24 часа)"
                  : "Bron qilish (24 soat)"
                : ru
                ? "Оформить заказ"
                : "Buyurtma berish"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

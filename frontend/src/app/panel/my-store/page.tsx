"use client";

import { useCallback, useEffect, useState } from "react";
import { ImagePlus, Send, X } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { PanelShell } from "@/components/PanelShell";
import type { ProductBrief } from "@/lib/api";
import { pickText } from "@/lib/i18n";
import {
  getTenantMyStore,
  getTenantRequests,
  resolveMediaUrl,
  submitTenantRequest,
  uploadProductImage,
  type ModerationRow,
  type PanelPromoRow,
  type PanelStoreCompact,
} from "@/lib/panelApi";

function TenantCabinetBody() {
  const { lang } = useLanguage();
  const ru = lang === "ru";

  const [store, setStore] = useState<PanelStoreCompact | null>(null);
  const [promos, setPromos] = useState<PanelPromoRow[]>([]);
  const [products, setProducts] = useState<ProductBrief[]>([]);
  const [requests, setRequests] = useState<ModerationRow[]>([]);
  const [mode, setMode] = useState<"store_update" | "promo_request" | "product_request">(
    "product_request"
  );

  // Store update fields
  const [workingHours, setWorkingHours] = useState("");
  const [phone, setPhone] = useState("");
  const [descriptionUz, setDescriptionUz] = useState("");

  // Promo request fields
  const [promoTitleUz, setPromoTitleUz] = useState("");
  const [promoTitleRu, setPromoTitleRu] = useState("");
  const [promoDiscount, setPromoDiscount] = useState("");

  // Product request fields
  const [prodNameUz, setProdNameUz] = useState("");
  const [prodNameRu, setProdNameRu] = useState("");
  const [prodPrice, setProdPrice] = useState("");
  const [prodInStock, setProdInStock] = useState(true);
  const [prodImages, setProdImages] = useState<string[]>([]);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [uploadErr, setUploadErr] = useState("");

  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (prodImages.length >= 3) {
      setUploadErr(ru ? "Максимум 3 изображения." : "Maksimum 3 ta rasm yuklash mumkin.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadErr(ru ? "Размер файла не более 5 МБ." : "Rasm hajmi 5 MB dan oshmasligi kerak.");
      return;
    }
    setUploadErr("");
    setUploadingImg(true);
    try {
      const url = await uploadProductImage(file);
      setProdImages((prev) => [...prev, url]);
    } catch (err) {
      setUploadErr(err instanceof Error ? err.message : "Upload error");
    } finally {
      setUploadingImg(false);
    }
  };

  const load = useCallback(async () => {
    const [storeData, reqData] = await Promise.all([
      getTenantMyStore(),
      getTenantRequests(),
    ]);
    setStore(storeData.store);
    setPromos(storeData.promotions);
    setProducts(storeData.products || []);
    setRequests(reqData);
    setWorkingHours(storeData.store.working_hours);
    setPhone(storeData.store.phone);
    setDescriptionUz(storeData.store.description_uz);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setNotice("");
    try {
      let payload: Record<string, string | number | boolean | string[]>;
      if (mode === "store_update") {
        payload = {
          request_type: "store_update",
          working_hours: workingHours,
          phone,
          description_uz: descriptionUz,
          message,
        };
      } else if (mode === "promo_request") {
        payload = {
          request_type: "promo_request",
          promo_title_uz: promoTitleUz,
          promo_title_ru: promoTitleRu || promoTitleUz,
          promo_discount: promoDiscount,
          message,
        };
      } else {
        payload = {
          request_type: "product_request",
          product_name_uz: prodNameUz,
          product_name_ru: prodNameRu || prodNameUz,
          product_price_uzs: Number(prodPrice) || 0,
          product_in_stock: prodInStock,
          product_images: prodImages,
          message,
        };
      }
      await submitTenantRequest(payload);
      setMessage("");
      setPromoTitleUz("");
      setPromoTitleRu("");
      setPromoDiscount("");
      setProdNameUz("");
      setProdNameRu("");
      setProdPrice("");
      setProdImages([]);
      setNotice(
        ru
          ? "Заявка отправлена в очередь модерации администратора!"
          : "So'rovingiz admin moderatsiya navbatiga yuborildi!"
      );
      await load();
    } finally {
      setSubmitting(false);
    }
  };

  if (!store) {
    return <div className="h-56 animate-pulse rounded-3xl bg-[var(--surface)]" />;
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <span className="inline-flex rounded-full bg-[var(--copper-tint)] px-3 py-1 text-xs font-semibold text-[var(--copper)]">
          {store.floor_number}-{ru ? "этаж" : "qavat"} ·{" "}
          {pickText(lang, store.category_name_uz, store.category_name_ru)}
        </span>
        <h1 className="mt-2 font-display text-4xl font-medium text-[var(--ink)]">
          {store.name}
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          {pickText(lang, store.description_uz, store.description_ru)}
        </p>
        <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-[var(--ink)]">
          <span>
            {ru ? "Часы работы" : "Ish vaqti"}: {store.working_hours}
          </span>
          <span>
            {ru ? "Телефон" : "Telefon"}: {store.phone}
          </span>
          <span>
            {ru ? "Товары" : "Mahsulotlar"}: {products.length}
          </span>
          <span>
            {ru ? "Активные акции" : "Faol aksiyalar"}:{" "}
            {promos.filter((p) => p.is_currently_active).length}
          </span>
        </div>
      </section>

      {/* Submission Form */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[var(--ink)]">
            {ru ? "Отправить на модерацию" : "Moderatsiyaga yuborish"}
          </h2>
          <div className="inline-flex flex-wrap rounded-full border border-[var(--border)] bg-[var(--bg)] p-1">
            {[
              { id: "product_request" as const, uz: "Yangi mahsulot", ru: "Новый товар" },
              { id: "promo_request" as const, uz: "Yangi aksiya", ru: "Новая акция" },
              { id: "store_update" as const, uz: "Do'kon ma'lumoti", ru: "Данные магазина" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold ${
                  mode === tab.id
                    ? "bg-[var(--ink)] text-white"
                    : "text-[var(--ink-muted)]"
                }`}
              >
                {ru ? tab.ru : tab.uz}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === "product_request" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)]">
                  {ru ? "Название товара (UZ) *" : "Mahsulot nomi (UZ) *"}
                </label>
                <input
                  required
                  value={prodNameUz}
                  onChange={(e) => setProdNameUz(e.target.value)}
                  placeholder="Masalan: Charm mokasin"
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)]">
                  {ru ? "Название товара (RU)" : "Mahsulot nomi (RU)"}
                </label>
                <input
                  value={prodNameRu}
                  onChange={(e) => setProdNameRu(e.target.value)}
                  placeholder="Кожаные мокасины"
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)]">
                  {ru ? "Цена (сум) *" : "Narxi (so'm) *"}
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  value={prodPrice}
                  onChange={(e) => setProdPrice(e.target.value)}
                  placeholder="650000"
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[var(--ink)]">
                  <input
                    type="checkbox"
                    checked={prodInStock}
                    onChange={(e) => setProdInStock(e.target.checked)}
                    className="h-4 w-4 accent-[var(--copper)]"
                  />
                  {ru ? "В наличии" : "Sotuvda mavjud"}
                </label>
              </div>
              <div className="sm:col-span-2 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-medium text-[var(--ink-muted)]">
                    {ru
                      ? `Фото товара (${prodImages.length}/3 · макс. 5 МБ · авто WebP)`
                      : `Mahsulot rasmlari (${prodImages.length}/3 · max 5 MB · avto WebP)`}
                  </label>
                  {prodImages.length < 3 && (
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--copper-soft)]">
                      <ImagePlus className="h-3.5 w-3.5 text-[var(--copper)]" />
                      <span>
                        {uploadingImg
                          ? ru
                            ? "Загрузка..."
                            : "Yuklanmoqda..."
                          : ru
                          ? "Загрузить фото"
                          : "Rasm yuklash"}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={uploadingImg}
                        onChange={(e) => void handleImagePick(e)}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
                {uploadErr && (
                  <p className="text-xs font-medium text-rose-700">{uploadErr}</p>
                )}
                {prodImages.length > 0 && (
                  <div className="flex flex-wrap gap-2.5">
                    {prodImages.map((url) => (
                      <div key={url} className="relative">
                        <img
                          src={resolveMediaUrl(url)}
                          alt="Preview"
                          className="h-20 w-20 rounded-xl border border-[var(--border)] object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setProdImages((prev) => prev.filter((item) => item !== url))
                          }
                          aria-label="Remove image"
                          className="absolute -right-1.5 -top-1.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-[var(--ink)] text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : mode === "store_update" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)]">
                  {ru ? "Часы работы" : "Ish vaqti"}
                </label>
                <input
                  value={workingHours}
                  onChange={(e) => setWorkingHours(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)]">
                  {ru ? "Телефон" : "Telefon"}
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[var(--ink-muted)]">
                  {ru ? "Описание (UZ)" : "Tavsif (UZ)"}
                </label>
                <textarea
                  rows={2}
                  value={descriptionUz}
                  onChange={(e) => setDescriptionUz(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)]">
                  {ru ? "Заголовок акции (UZ) *" : "Aksiya sarlavhasi (UZ) *"}
                </label>
                <input
                  required
                  value={promoTitleUz}
                  onChange={(e) => setPromoTitleUz(e.target.value)}
                  placeholder="Masalan: Bahorgi kolleksiyaga -20%"
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)]">
                  {ru ? "Скидка" : "Chegirma belgisi"}
                </label>
                <input
                  value={promoDiscount}
                  onChange={(e) => setPromoDiscount(e.target.value)}
                  placeholder="-20% / 1+1"
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[var(--ink-muted)]">
                  {ru ? "Заголовок акции (RU)" : "Aksiya sarlavhasi (RU)"}
                </label>
                <input
                  value={promoTitleRu}
                  onChange={(e) => setPromoTitleRu(e.target.value)}
                  placeholder="Скидка -20% на весеннюю коллекцию"
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)]">
              {ru ? "Комментарий для модератора" : "Qo'shimcha izoh (admin uchun)"}
            </label>
            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
            />
          </div>

          {notice && (
            <p className="rounded-xl bg-[var(--copper-tint)] px-3.5 py-2 text-xs font-semibold text-[var(--copper)]">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--copper)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--copper-hover)] disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {submitting
              ? "..."
              : ru
              ? "Отправить на модерацию"
              : "Moderatsiyaga yuborish"}
          </button>
        </form>
      </section>

      {/* Current Live Products */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="text-base font-semibold text-[var(--ink)]">
          {ru ? `Товары на сайте (${products.length})` : `Saytdagi mahsulotlarim (${products.length})`}
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {products.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-xs"
            >
              <span className="font-semibold text-[var(--ink)]">
                {pickText(lang, p.name_uz, p.name_ru)}
              </span>
              <span className="font-semibold text-[var(--copper)]">
                {p.price_uzs.toLocaleString("ru-RU")} {ru ? "сум" : "so'm"}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Tenant Request History */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="text-base font-semibold text-[var(--ink)]">
          {ru ? `Мои заявки (${requests.length})` : `Yuborilgan so'rovlarim (${requests.length})`}
        </h2>
        <div className="mt-4 space-y-2.5">
          {requests.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-xs"
            >
              <div>
                <span className="font-semibold text-[var(--ink)]">#{r.id}</span>{" "}
                <span className="text-[var(--ink-muted)]">
                  {r.payload_json.product_name_uz ||
                    r.payload_json.promo_title_uz ||
                    r.payload_json.working_hours ||
                    r.payload_json.message ||
                    "Update"}
                </span>
                {r.review_note && (
                  <span className="ml-2 text-[var(--copper)]">· {r.review_note}</span>
                )}
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 font-semibold ${
                  r.status === "approved"
                    ? "bg-emerald-100 text-emerald-800"
                    : r.status === "rejected"
                    ? "bg-rose-100 text-rose-800"
                    : "bg-[var(--copper-tint)] text-[var(--copper)]"
                }`}
              >
                {r.status === "approved"
                  ? ru
                    ? "Одобрено"
                    : "Tasdiqlangan"
                  : r.status === "rejected"
                  ? ru
                    ? "Отклонено"
                    : "Rad etilgan"
                  : ru
                  ? "Ожидает"
                  : "Kutilmoqda"}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function PanelMyStorePage() {
  return <PanelShell>{() => <TenantCabinetBody />}</PanelShell>;
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { ImagePlus, Minus, Plus, Send, X } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { PanelShell } from "@/components/PanelShell";
import type { ProductBrief } from "@/lib/api";
import { pickText } from "@/lib/i18n";
import {
  getTenantMyStore,
  notifyBadgeRefresh,
  resolveMediaUrl,
  submitTenantRequest,
  toggleTenantProductStock,
  updateTenantProductStockQty,
  uploadProductImage,
} from "@/lib/panelApi";

function MyProductsBody() {
  const { lang } = useLanguage();
  const ru = lang === "ru";

  const [products, setProducts] = useState<ProductBrief[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [nameUz, setNameUz] = useState("");
  const [nameRu, setNameRu] = useState("");
  const [descUz, setDescUz] = useState("");
  const [descRu, setDescRu] = useState("");
  const [price, setPrice] = useState("");
  const [inStock, setInStock] = useState(true);
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getTenantMyStore();
      setProducts(data.products || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const resetForm = () => {
    setNameUz("");
    setNameRu("");
    setDescUz("");
    setDescRu("");
    setPrice("");
    setInStock(true);
    setImages([]);
    setUploadErr("");
    setShowForm(false);
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (images.length >= 3) {
      setUploadErr(ru ? "Максимум 3 изображения." : "Maksimum 3 ta rasm yuklash mumkin.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadErr(ru ? "Размер не более 5 МБ." : "Rasm hajmi 5 MB dan oshmasin.");
      return;
    }
    setUploadErr("");
    setUploading(true);
    try {
      const url = await uploadProductImage(file);
      setImages((prev) => [...prev, url]);
    } catch (err) {
      setUploadErr(err instanceof Error ? err.message : "Upload error");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setNotice("");
    try {
      await submitTenantRequest({
        request_type: "product_request",
        product_name_uz: nameUz,
        product_name_ru: nameRu || nameUz,
        product_description_uz: descUz,
        product_description_ru: descRu || descUz,
        product_price_uzs: Number(price) || 0,
        product_in_stock: inStock,
        product_images: images,
      });
      resetForm();
      setNotice(
        ru
          ? "Новый товар отправлен на модерацию! Отслеживайте статус в «Мои заявки»."
          : "Yangi mahsulot moderatsiyaga yuborildi! Holatini «So'rovlarim» bo'limida kuzating."
      );
      notifyBadgeRefresh();
    } finally {
      setSubmitting(false);
    }
  };

  const handleStockToggle = async (item: ProductBrief) => {
    const updated = await toggleTenantProductStock(item.id, !item.in_stock);
    setProducts((prev) =>
      prev.map((p) =>
        p.id === item.id
          ? { ...p, in_stock: updated.in_stock, stock_qty: updated.stock_qty }
          : p
      )
    );
  };

  const handleQtyChange = async (item: ProductBrief, delta: number) => {
    const currentQty = item.stock_qty ?? (item.in_stock ? 10 : 0);
    const nextQty = Math.max(0, currentQty + delta);
    const updated = await updateTenantProductStockQty(item.id, nextQty);
    setProducts((prev) =>
      prev.map((p) =>
        p.id === item.id
          ? { ...p, in_stock: updated.in_stock, stock_qty: updated.stock_qty }
          : p
      )
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl font-medium text-[var(--ink)]">
            {ru ? `Мои товары (${products.length})` : `Mahsulotlarim (${products.length})`}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            {ru
              ? "Наличие можно менять мгновенно; новые товары публикуются после модерации."
              : "Sotuvda bor/yo'qligini darhol o'zgartirishingiz mumkin; yangi mahsulotlar moderatsiyadan so'ng chiqadi."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--copper)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--copper-hover)]"
        >
          <Plus className="h-4 w-4" />
          {ru ? "Добавить товар" : "Yangi mahsulot"}
        </button>
      </div>

      {notice && (
        <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {notice}
        </p>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6"
        >
          <h2 className="text-base font-semibold text-[var(--ink)]">
            {ru ? "Заявка на новый товар" : "Yangi mahsulot qo'shish (moderatsiyaga)"}
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)]">
                {ru ? "Название (UZ) *" : "Mahsulot nomi (UZ) *"}
              </label>
              <input
                required
                value={nameUz}
                onChange={(e) => setNameUz(e.target.value)}
                placeholder="Charm mokasin"
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)]">
                {ru ? "Название (RU)" : "Mahsulot nomi (RU)"}
              </label>
              <input
                value={nameRu}
                onChange={(e) => setNameRu(e.target.value)}
                placeholder="Кожаные мокасины"
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)]">
                {ru ? "Описание (UZ)" : "Mahsulot izohi / tavsifi (UZ)"}
              </label>
              <textarea
                rows={2}
                value={descUz}
                onChange={(e) => setDescUz(e.target.value)}
                placeholder="100% tabiiy charm, 39–44 o'lchamlar"
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)]">
                {ru ? "Описание (RU)" : "Mahsulot izohi / tavsifi (RU)"}
              </label>
              <textarea
                rows={2}
                value={descRu}
                onChange={(e) => setDescRu(e.target.value)}
                placeholder="100% натуральная кожа, размеры 39–44"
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
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="650000"
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
              />
            </div>
            <div className="flex items-end pb-2.5">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[var(--ink)]">
                <input
                  type="checkbox"
                  checked={inStock}
                  onChange={(e) => setInStock(e.target.checked)}
                  className="h-4 w-4 accent-[var(--copper)]"
                />
                {ru ? "В наличии" : "Sotuvda mavjud"}
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--ink-muted)]">
                {ru
                  ? `Фото (${images.length}/3 · макс. 5 МБ · авто WebP)`
                  : `Rasmlar (${images.length}/3 · max 5 MB · avto WebP)`}
              </span>
              {images.length < 3 && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--copper-soft)]">
                  <ImagePlus className="h-3.5 w-3.5 text-[var(--copper)]" />
                  <span>
                    {uploading
                      ? "..."
                      : ru
                      ? "Загрузить фото"
                      : "Rasm yuklash"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploading}
                    onChange={(e) => void handleImagePick(e)}
                    className="hidden"
                  />
                </label>
              )}
            </div>
            {uploadErr && <p className="text-xs font-medium text-rose-700">{uploadErr}</p>}
            {images.length > 0 && (
              <div className="flex flex-wrap gap-2.5">
                {images.map((url) => (
                  <div key={url} className="relative">
                    <img
                      src={resolveMediaUrl(url)}
                      alt="Preview"
                      className="h-20 w-20 rounded-xl border border-[var(--border)] object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((x) => x !== url))}
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-[var(--ink)] text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--copper)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--copper-hover)] disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting ? "..." : ru ? "Отправить на модерацию" : "Moderatsiyaga yuborish"}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--bg)] px-5 py-2.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--copper-soft)]"
            >
              {ru ? "Отмена" : "Bekor qilish"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="h-44 animate-pulse rounded-3xl bg-[var(--surface)]" />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {products.map((p) => {
            const firstImg = p.images && p.images.length > 0 ? p.images[0] : "";
            return (
              <article
                key={p.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
              >
                {firstImg && (
                  <img
                    src={resolveMediaUrl(firstImg)}
                    alt={pickText(lang, p.name_uz, p.name_ru)}
                    className="h-40 w-full object-cover"
                  />
                )}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-semibold text-[var(--ink)]">
                        {pickText(lang, p.name_uz, p.name_ru)}
                      </h3>
                      <button
                        type="button"
                        onClick={() => void handleStockToggle(p)}
                        className={`shrink-0 cursor-pointer rounded-full px-3 py-0.5 text-xs font-semibold ${
                          p.in_stock
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {p.in_stock
                          ? ru
                            ? "В наличии"
                            : "Mavjud"
                          : ru
                          ? "Нет в наличии"
                          : "Tugagan"}
                      </button>
                    </div>
                    {(p.description_uz || p.description_ru) && (
                      <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
                        {pickText(lang, p.description_uz || "", p.description_ru || "")}
                      </p>
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-lg font-semibold tabular-nums text-[var(--copper)]">
                      {p.price_uzs.toLocaleString("ru-RU")}{" "}
                      <span className="text-xs font-medium text-[var(--ink-muted)]">
                        {ru ? "сум" : "so'm"}
                      </span>
                    </div>

                    <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg)] p-0.5">
                      <button
                        type="button"
                        onClick={() => void handleQtyChange(p, -1)}
                        aria-label="Decrease stock"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--copper)]"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="min-w-8 text-center text-xs font-bold tabular-nums text-[var(--ink)]">
                        {p.stock_qty ?? (p.in_stock ? 10 : 0)}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleQtyChange(p, 1)}
                        aria-label="Increase stock"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--copper)]"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function PanelMyProductsPage() {
  return <PanelShell>{() => <MyProductsBody />}</PanelShell>;
}

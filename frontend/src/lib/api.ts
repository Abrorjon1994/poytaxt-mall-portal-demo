export interface Floor {
  id: number;
  number: number;
  name_uz: string;
  name_ru: string;
  svg_map_key: string;
  store_count: number;
}

export interface Category {
  id: number;
  slug: string;
  name_uz: string;
  name_ru: string;
  icon: string;
  order: number;
  store_count: number;
}

export interface PromotionBrief {
  id: number;
  title_uz: string;
  title_ru: string;
  description_uz: string;
  description_ru: string;
  discount_label: string;
  banner_url: string;
  starts_at: string;
  ends_at: string;
}

export interface StoreSummary {
  id: number;
  slug: string;
  name: string;
  zone_id: string;
  floor_number: number;
  category_slug?: string;
}

export interface Promotion extends PromotionBrief {
  store: StoreSummary;
}

export interface Store {
  id: number;
  slug: string;
  name: string;
  category: Category;
  floor: Floor;
  zone_id: string;
  working_hours: string;
  phone: string;
  telegram_handle: string;
  logo_url: string;
  cover_url: string;
  active_promo_count: number;
}

export interface ProductVariantView {
  id: number;
  label_uz: string;
  label_ru: string;
  price_uzs: number;
  stock_qty: number;
  order: number;
}

export interface ProductBrief {
  id: number;
  name_uz: string;
  name_ru: string;
  description_uz?: string;
  description_ru?: string;
  price_uzs: number;
  stock_qty?: number;
  in_stock: boolean;
  images?: string[];
  variants?: ProductVariantView[];
}

export interface ProductCatalogItem extends ProductBrief {
  store: StoreSummary;
}

export interface ProductDetailView extends ProductCatalogItem {
  related_products: ProductBrief[];
}

export interface StoreDetail extends Store {
  description_uz: string;
  description_ru: string;
  keywords: string;
  active_promotions: PromotionBrief[];
  products: ProductBrief[];
}

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`API error ${res.status} for ${path}`);
  }
  return res.json() as Promise<T>;
}

export function getFloors(): Promise<Floor[]> {
  return fetchJson<Floor[]>("/api/floors/");
}

export function getCategories(): Promise<Category[]> {
  return fetchJson<Category[]>("/api/categories/");
}

export interface StoreQueryParams {
  q?: string;
  category?: string;
  floor?: string | number;
  hasPromo?: boolean;
}

export function getStores(params: StoreQueryParams = {}): Promise<Store[]> {
  const search = new URLSearchParams();
  if (params.q?.trim()) search.set("q", params.q.trim());
  if (params.category?.trim()) search.set("category", params.category.trim());
  if (params.floor !== undefined && String(params.floor).trim() !== "") {
    search.set("floor", String(params.floor).trim());
  }
  if (params.hasPromo) search.set("has_promo", "true");
  const qs = search.toString();
  return fetchJson<Store[]>(`/api/stores/${qs ? `?${qs}` : ""}`);
}

export function getPopularStores(perCategory = 2, days = 14): Promise<Store[]> {
  return fetchJson<Store[]>(
    `/api/stores/popular/?per_category=${perCategory}&days=${days}`
  );
}

export interface ProductQueryParams {
  q?: string;
  category?: string;
  floor?: string | number;
  inStock?: boolean;
  sort?: "name" | "price_asc" | "price_desc";
}

export function getProducts(params: ProductQueryParams = {}): Promise<ProductCatalogItem[]> {
  const search = new URLSearchParams();
  if (params.q?.trim()) search.set("q", params.q.trim());
  if (params.category?.trim()) search.set("category", params.category.trim());
  if (params.floor !== undefined && String(params.floor).trim() !== "") {
    search.set("floor", String(params.floor).trim());
  }
  if (params.inStock) search.set("in_stock", "true");
  if (params.sort && params.sort !== "name") search.set("sort", params.sort);
  const qs = search.toString();
  return fetchJson<ProductCatalogItem[]>(`/api/products/${qs ? `?${qs}` : ""}`);
}

export interface EventItem {
  id: number;
  title_uz: string;
  title_ru: string;
  description_uz: string;
  description_ru: string;
  location_uz: string;
  location_ru: string;
  event_type: "holiday" | "music" | "kids" | "fashion" | "market";
  image_url: string;
  starts_at: string;
  ends_at: string;
}

export function getEvents(): Promise<EventItem[]> {
  return fetchJson<EventItem[]>("/api/events/");
}

export interface FeedbackPayload {
  name: string;
  phone?: string;
  topic: "suggestion" | "complaint" | "partnership" | "other";
  message: string;
}

export function submitFeedback(payload: FeedbackPayload): Promise<{ id: number }> {
  return fetchJson<{ id: number }>("/api/feedback/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export interface OrderItemView {
  id: number;
  product_id: number | null;
  variant_id?: number | null;
  product_name_uz: string;
  product_name_ru: string;
  variant_label_uz?: string;
  variant_label_ru?: string;
  unit_price_uzs: number;
  quantity: number;
  line_total_uzs: number;
}

export interface OrderView {
  id: number;
  code: string;
  store: StoreSummary;
  customer_name: string;
  customer_phone: string;
  fulfillment_type: "pickup" | "delivery";
  delivery_address: string;
  note: string;
  payment_method: "on_pickup" | "click_demo" | "payme_demo";
  payment_status: "unpaid" | "paid_demo" | "refunded_demo";
  subtotal_uzs: number;
  delivery_fee_uzs: number;
  total_uzs: number;
  status: "new" | "confirmed" | "ready" | "completed" | "cancelled" | "expired";
  reject_reason: string;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
  items: OrderItemView[];
}

export interface OrderCreatePayload {
  customer_name: string;
  customer_phone: string;
  fulfillment_type: "pickup" | "delivery";
  delivery_address?: string;
  note?: string;
  payment_method: "on_pickup" | "click_demo" | "payme_demo";
  items: Array<{ product_id: number; variant_id?: number | null; quantity: number }>;
}

export function getProductById(id: string | number): Promise<ProductDetailView> {
  return fetchJson<ProductDetailView>(`/api/products/${id}/`);
}

export function demoPaymentAction(
  code: string,
  action: "confirm" | "fail" | "cancel"
): Promise<{
  order: OrderView;
  transaction: { provider: string; status: string; amount_uzs: number; external_id: string };
}> {
  return fetchJson("/api/payments/demo/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, action }),
  });
}

export function createOrders(payload: OrderCreatePayload): Promise<{ orders: OrderView[] }> {
  return fetchJson<{ orders: OrderView[] }>("/api/orders/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function trackOrder(code: string): Promise<OrderView> {
  return fetchJson<OrderView>(`/api/orders/track/?code=${encodeURIComponent(code.trim())}`);
}

export function getStoreBySlug(slug: string): Promise<StoreDetail> {
  return fetchJson<StoreDetail>(`/api/stores/${encodeURIComponent(slug)}/`);
}

export function getPromotions(storeSlug?: string): Promise<Promotion[]> {
  const qs = storeSlug ? `?store=${encodeURIComponent(storeSlug)}` : "";
  return fetchJson<Promotion[]>(`/api/promos/${qs}`);
}

export type AnalyticsEventType =
  | "search"
  | "store_view"
  | "contact_click"
  | "promo_view";

export function trackEvent(payload: {
  event_type: AnalyticsEventType;
  store_slug?: string;
  query_text?: string;
  source?: "web" | "bot";
}): void {
  if (typeof window === "undefined") return;
  void fetch(`${API_BASE_URL}/api/analytics/events/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      source: "web",
      ...payload,
    }),
    keepalive: true,
  }).catch(() => {
    // Analytics must never interrupt the user experience.
  });
}

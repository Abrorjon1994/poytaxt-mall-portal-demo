import { API_BASE_URL, type OrderView, type ProductBrief } from "./api";
import type { Lang } from "./i18n";

export type UserRole = "superadmin" | "content_manager" | "tenant" | "analyst";

export interface PanelStoreCompact {
  id: number;
  slug: string;
  name: string;
  zone_id: string;
  floor_number: number;
  category_name_uz: string;
  category_name_ru: string;
  working_hours: string;
  phone: string;
  telegram_handle: string;
  description_uz: string;
  description_ru: string;
  is_active: boolean;
}

export interface PanelUser {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_superuser?: boolean;
  telegram_id: number | null;
  store: PanelStoreCompact | null;
}

export interface PanelStoreRow {
  id: number;
  slug: string;
  name: string;
  zone_id: string;
  floor: number;
  floor_number: number;
  category: number;
  category_name_uz: string;
  working_hours: string;
  phone: string;
  telegram_handle: string;
  is_active: boolean;
  deactivation_reason?: string;
}

export interface PanelPromoRow {
  id: number;
  store: number;
  store_name: string;
  store_slug: string;
  title_uz: string;
  title_ru: string;
  description_uz: string;
  description_ru: string;
  discount_label: string;
  starts_at: string;
  ends_at: string;
  is_active: boolean;
  is_currently_active: boolean;
}

export interface ModerationRow {
  id: number;
  store: number;
  store_name: string;
  store_slug: string;
  floor_number: number;
  submitted_by_tg_id: string;
  payload_json: Record<string, string>;
  status: "pending" | "approved" | "rejected";
  reviewed_by_username: string;
  review_note: string;
  seen_by_tenant: boolean;
  created_at: string;
  reviewed_at: string | null;
}

export interface AuditRow {
  id: number;
  actor_username: string;
  action: string;
  target_model: string;
  target_id: string;
  changes_json: Record<string, unknown>;
  created_at: string;
}

export interface AnalyticsSummary {
  days: number;
  total_events: number;
  by_type: Record<string, number>;
  by_source: Record<string, number>;
  top_queries: Array<{ query_text: string; total: number }>;
  top_stores: Array<{ store__slug: string; store__name: string; total: number }>;
  daily_counts: Array<{ day: string; total: number }>;
}

export interface PanelUserRow {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_superuser?: boolean;
  store_name: string;
  is_active: boolean;
}

const TOKEN_KEY = "poytaxt_panel_token";

export function getSavedToken(): string {
  if (typeof window === "undefined") return "";
  try {
    return (
      window.localStorage.getItem(TOKEN_KEY) ||
      window.sessionStorage.getItem(TOKEN_KEY) ||
      ""
    );
  } catch {
    return "";
  }
}

export function saveToken(token: string, remember = true): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.sessionStorage.removeItem(TOKEN_KEY);
    if (token) {
      if (remember) {
        window.localStorage.setItem(TOKEN_KEY, token);
      } else {
        window.sessionStorage.setItem(TOKEN_KEY, token);
      }
    }
  } catch {
    // ignore
  }
}

async function authFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getSavedToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Token ${token}`;
  }
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errData = await res.json();
      if (errData?.detail) detail = errData.detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export async function loginPanel(
  username: string,
  password: string,
  remember = true
): Promise<{ token: string; user: PanelUser }> {
  const data = await authFetch<{ token: string; user: PanelUser }>("/api/auth/login/", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  saveToken(data.token, remember);
  return data;
}

export async function logoutPanel(): Promise<void> {
  try {
    await authFetch("/api/auth/logout/", { method: "POST" });
  } finally {
    saveToken("");
  }
}

export function getCurrentUser(): Promise<PanelUser> {
  return authFetch<PanelUser>("/api/auth/me/");
}

export function updateProfile(payload: {
  full_name: string;
  email: string;
  telegram_id?: number | null;
}): Promise<PanelUser> {
  return authFetch<PanelUser>("/api/auth/profile/", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function changePassword(payload: {
  current_password: string;
  new_password: string;
}): Promise<{ status: string }> {
  return authFetch<{ status: string }>("/api/auth/change-password/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export interface TelegramLinkResponse {
  token: string;
  deep_link: string;
  command: string;
  expires_at: string;
  bot_username: string;
}

export function createTelegramLinkToken(): Promise<TelegramLinkResponse> {
  return authFetch<TelegramLinkResponse>("/api/auth/telegram/link-token/", {
    method: "POST",
  });
}

export function unlinkTelegram(): Promise<PanelUser> {
  return authFetch<PanelUser>("/api/auth/telegram/unlink/", {
    method: "DELETE",
  });
}

export async function uploadProductImage(file: File): Promise<string> {
  const token = getSavedToken();
  const form = new FormData();
  form.append("image", file);
  const res = await fetch(`${API_BASE_URL}/api/panel/uploads/product-image/`, {
    method: "POST",
    headers: token ? { Authorization: `Token ${token}` } : {},
    body: form,
  });
  if (!res.ok) {
    let detail = `Upload failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) detail = data.detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }
  const data = (await res.json()) as { url: string };
  return data.url;
}

export function resolveMediaUrl(url: string): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/images/") || url.startsWith("/models/")) return url;
  return `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

export function getPanelOverview(): Promise<Record<string, unknown>> {
  return authFetch<Record<string, unknown>>("/api/panel/overview/");
}

export function getPanelOrders(statusFilter = ""): Promise<OrderView[]> {
  const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : "";
  return authFetch<OrderView[]>(`/api/panel/orders/${qs}`);
}

export function updatePanelOrderStatus(
  id: number,
  status: OrderView["status"],
  reject_reason = ""
): Promise<OrderView> {
  return authFetch<OrderView>(`/api/panel/orders/${id}/status/`, {
    method: "PATCH",
    body: JSON.stringify({ status, reject_reason }),
  });
}

export function getPanelStores(): Promise<PanelStoreRow[]> {
  return authFetch<PanelStoreRow[]>("/api/panel/stores/");
}

export function patchPanelStore(
  id: number,
  payload: Partial<PanelStoreRow>
): Promise<PanelStoreRow> {
  return authFetch<PanelStoreRow>(`/api/panel/stores/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function getPanelPromos(): Promise<PanelPromoRow[]> {
  return authFetch<PanelPromoRow[]>("/api/panel/promos/");
}

export function createPanelPromo(payload: {
  store: number;
  title_uz: string;
  title_ru: string;
  description_uz: string;
  description_ru: string;
  discount_label: string;
  ends_at: string;
  is_active: boolean;
}): Promise<PanelPromoRow> {
  return authFetch<PanelPromoRow>("/api/panel/promos/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function patchPanelPromo(
  id: number,
  payload: Partial<PanelPromoRow>
): Promise<PanelPromoRow> {
  return authFetch<PanelPromoRow>(`/api/panel/promos/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function getModerationRequests(statusFilter = ""): Promise<ModerationRow[]> {
  const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : "";
  return authFetch<ModerationRow[]>(`/api/panel/moderation/${qs}`);
}

export function reviewModerationRequest(
  id: number,
  status: "approved" | "rejected",
  note: string
): Promise<ModerationRow> {
  return authFetch<ModerationRow>(`/api/panel/moderation/${id}/review/`, {
    method: "POST",
    body: JSON.stringify({ status, note }),
  });
}

export function getAuditLogs(): Promise<AuditRow[]> {
  return authFetch<AuditRow[]>("/api/panel/audit/");
}

export function getPanelUsers(): Promise<PanelUserRow[]> {
  return authFetch<PanelUserRow[]>("/api/panel/users/");
}

export function createPanelUser(payload: {
  username: string;
  full_name: string;
  email?: string;
  password: string;
  role: UserRole;
  store_id?: number | null;
}): Promise<PanelUserRow> {
  return authFetch<PanelUserRow>("/api/panel/users/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function patchPanelUser(
  id: number,
  payload: { is_active: boolean }
): Promise<PanelUserRow> {
  return authFetch<PanelUserRow>(`/api/panel/users/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function getTenantMyStore(): Promise<{
  store: PanelStoreCompact;
  promotions: PanelPromoRow[];
  products: ProductBrief[];
}> {
  return authFetch("/api/panel/tenant/store/");
}

export function getTenantRequests(): Promise<ModerationRow[]> {
  return authFetch<ModerationRow[]>("/api/panel/tenant/requests/");
}

export function submitTenantRequest(
  payload: Record<string, string | number | boolean | string[]>
): Promise<ModerationRow> {
  return authFetch<ModerationRow>("/api/panel/tenant/requests/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function markTenantRequestSeen(
  id: number
): Promise<{ id: number; seen_by_tenant: boolean; unread_requests: number }> {
  return authFetch(`/api/panel/tenant/requests/${id}/mark-seen/`, {
    method: "POST",
  });
}

export function toggleTenantProductStock(
  id: number,
  in_stock: boolean
): Promise<ProductBrief> {
  return authFetch<ProductBrief>(`/api/panel/tenant/products/${id}/`, {
    method: "PATCH",
    body: JSON.stringify({ in_stock }),
  });
}

export function updateTenantProductStockQty(
  id: number,
  stock_qty: number
): Promise<ProductBrief> {
  return authFetch<ProductBrief>(`/api/panel/tenant/products/${id}/`, {
    method: "PATCH",
    body: JSON.stringify({ stock_qty: Math.max(0, stock_qty) }),
  });
}

export function addTenantProductVariant(
  productId: number,
  payload: {
    label_uz: string;
    label_ru?: string;
    price_uzs: number;
    stock_qty: number;
  }
): Promise<ProductBrief> {
  return authFetch<ProductBrief>(`/api/panel/tenant/products/${productId}/variants/`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteTenantProductVariant(
  productId: number,
  variantId: number
): Promise<ProductBrief> {
  return authFetch<ProductBrief>(
    `/api/panel/tenant/products/${productId}/variants/${variantId}/`,
    { method: "DELETE" }
  );
}

export function notifyBadgeRefresh(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("poytaxt:badges-refresh"));
  }
}

export function getAnalyticsSummary(days: number): Promise<AnalyticsSummary> {
  return authFetch<AnalyticsSummary>(`/api/analytics/summary/?days=${days}`);
}

export async function downloadAnalyticsCsv(days: number): Promise<void> {
  const token = getSavedToken();
  const res = await fetch(`${API_BASE_URL}/api/analytics/export/?days=${days}`, {
    headers: token ? { Authorization: `Token ${token}` } : {},
  });
  if (!res.ok) throw new Error(`Export failed (${res.status})`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `poytaxt-analytics-${days}d.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function roleLabel(role: UserRole, lang: Lang = "uz"): string {
  if (lang === "ru") {
    switch (role) {
      case "superadmin":
        return "Админ";
      case "content_manager":
        return "Контент-менеджер";
      case "tenant":
        return "Арендатор";
      case "analyst":
        return "Аналитик";
    }
  }
  switch (role) {
    case "superadmin":
      return "Admin";
    case "content_manager":
      return "Kontent-menejer";
    case "tenant":
      return "Ijarachi";
    case "analyst":
      return "Analitik";
  }
}

export function roleLabelUz(role: UserRole): string {
  return roleLabel(role, "uz");
}

export interface ProductImportResult {
  created: number;
  updated: number;
  errors: Array<{ row: number; error: string }>;
}

export async function importPanelProducts(file: File): Promise<ProductImportResult> {
  const token = getSavedToken();
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_BASE_URL}/api/panel/import/products/`, {
    method: "POST",
    headers: token ? { Authorization: `Token ${token}` } : {},
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || `Import failed (${res.status})`);
  }
  return data as ProductImportResult;
}

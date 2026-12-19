# Arxitektura — «Poytaxt» Savdo Majmuasi Portali

> Faza 3 (2026-12-19). Asos: `docs/PRD.md` v0.2 va `docs/RESEARCH.md`.

## 1. Umumiy ko'rinish

```mermaid
flowchart LR
  Visitor["Tashrif buyuruvchi (Mobile / Desktop)"] --> FE["Next.js Web (Vercel)"]
  TgUser["Telegram foydalanuvchi / Ijarachi"] --> Bot["aiogram 3 Bot (Railway)"]
  Admin["Admin / Kontent-menejer"] --> BE["Django + DRF + Admin (Railway)"]
  FE -->|REST JSON API| BE
  Bot -->|Django ORM / API| BE
  BE --> DB[("PostgreSQL (Neon) / SQLite (dev)")]
  BE --> Media["Cloudflare R2 (Media)"]
```

## 2. Stack

| Qatlam | Texnologiya | Qaror (`docs/decisions.md`) |
|---|---|---|
| Frontend | Next.js (App Router), TypeScript, Tailwind CSS | 2026-12-19 — Final stack & UI direction |
| Backend & Admin | Python 3.12, Django 5, Django REST Framework | 2026-12-19 — Final stack |
| Telegram Bot | aiogram 3 (Django loyihasi ichida) | 2026-12-19 — Final stack |
| Database | PostgreSQL (`pg_trgm`) prod / SQLite local dev | 2026-12-19 — Final stack |
| Hosting | Vercel Hobby (FE) + Railway Hobby $5 (BE+Bot) + Neon Free (DB) + Cloudflare R2 | 2026-12-13 & 2026-12-19 |
| Auth | Django Session Auth (Admin) + RBAC groups; Bot: Telegram ID binding | 2026-12-19 — Final stack |

## 3. Ma'lumotlar modeli (Pilot MVP)

- **Floor**: `id`, `number`, `name_uz`, `name_ru`, `svg_map_key`, `is_active`
- **Category**: `id`, `slug`, `name_uz`, `name_ru`, `icon`, `order`
- **Store**: `id`, `slug`, `name`, `category` (FK), `floor` (FK), `zone_id` (SVG `store_id`, e.g. `A-01`), `description_uz`, `description_ru`, `working_hours`, `phone`, `telegram_handle`, `logo_url`, `cover_url`, `keywords`, `search_text` (normalized lowercase Latin for uz/ru/cyrillic search), `is_active`, `created_at`, `updated_at`
- **Promotion**: `id`, `store` (FK), `title_uz`, `title_ru`, `description_uz`, `description_ru`, `discount_label`, `banner_url`, `starts_at`, `ends_at`, `is_active` (expired promos filtered automatically)
- **ModerationRequest**: `id`, `store` (FK), `submitted_by_tg_id`, `payload_json`, `status` (`pending` / `approved` / `rejected`), `reviewed_by` (FK User), `review_note`, `created_at`, `reviewed_at`
- **AuditLog**: `id`, `actor` (FK User), `action`, `target_model`, `target_id`, `changes_json`, `created_at`
- **AnalyticsEvent**: `id`, `event_type` (`search` / `store_view` / `contact_click` / `promo_view`), `store` (FK, nullable), `query_text`, `created_at`

## 4. Asosiy oqimlar

1. **Qidiruv (lotin + kirill + rus):** Foydalanuvchi so'rovi backendda kichik harfli lotinga o'giriladi (`transliterate_to_latin`) va `Store.search_text` bo'yicha qidiriladi (prod: PostgreSQL `TrigramSimilarity`, local SQLite: `icontains` + token match).
2. **Katalog → Xarita:** Foydalanuvchi do'kon kartasidan "Xaritada ko'rish" ni bossa, `/map?floor=1&store=A-04` ochiladi, tegishli SVG zona ajratib ko'rsatiladi va pastki panelda do'kon ma'lumotlari chiqadi.
3. **Ijarachi → Moderatsiya:** Ijarachi Telegram botda o'z do'koni uchun aksiya yoki o'zgarish yuboradi → `ModerationRequest (pending)` yaratiladi → Kontent-menejer Django Admin'da tasdiqlaydi → `Store`/`Promotion` yangilanadi va `AuditLog` yoziladi.

## 5. Xavfsizlik

- Barcha maxfiy kalitlar (Django `SECRET_KEY`, `DATABASE_URL`, `TELEGRAM_BOT_TOKEN`) faqat `.env` da; frontendga faqat `NEXT_PUBLIC_API_URL` chiqadi.
- CORS faqat ruxsat etilgan frontend domenlariga ochiladi.
- Rate limiting: DRF throttling barcha public endpointlar (`GET /api/stores/`, `POST /api/analytics/events/`) uchun.
- RBAC: Django Groups (`superadmin`, `content_manager`, `tenant`, `analyst`).
- `GET /api/health/` — deploy va monitoring uchun `200 OK` va `VERSION` qaytaradi.

## 6. Papkalar tuzilmasi

```text
savdo-markazi-main/
├── backend/                  # Django + DRF + aiogram 3
│   ├── config/               # settings, urls, wsgi
│   ├── apps/
│   │   ├── directory/        # Floor, Category, Store, Promotion, search, API
│   │   ├── moderation/       # ModerationRequest, AuditLog
│   │   ├── analytics/        # AnalyticsEvent, stats API
│   │   └── bot/              # aiogram 3 handlers (Stage 4)
│   ├── manage.py
│   └── requirements.txt
├── frontend/                 # Next.js (App Router) + TypeScript + Tailwind
│   ├── src/
│   │   ├── app/              # pages: /, /stores, /stores/[slug], /map, /promos, /about
│   │   ├── components/       # UI components, SVG FloorMap, Header, Footer
│   │   └── lib/              # API client, i18n (uz/ru), design tokens
│   └── package.json
├── docs/                     # PRD, RESEARCH, ARCHITECTURE, STAGES, decisions
└── scripts/                  # docs_check.py, log_prompt.py, security_check.py
```

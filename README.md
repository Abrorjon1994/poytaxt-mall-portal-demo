# «Poytaxt» Savdo Majmuasi — Raqamli Portal

> Toshkentdagi savdo majmuasi uchun interaktiv do'konlar katalogi, qavat xaritasi, aksiyalar vitrinasi va Telegram bot portali (Portfolio MVP).

## Holat

- **Versiya:** `1.22.0` (Barcha 6 faza tugallandi — Vercel + Railway + Neon PostgreSQL + Cloudflare R2 + GitHub Actions CI jonli ishlamoqda)
- **Live Frontend:** https://poytaxt-mall-portal-demo.vercel.app
- **Boshqaruv kabineti (`/panel`):** https://poytaxt-mall-portal-demo.vercel.app/panel *(4 ta rol: Admin, Kontent-menejer, Ijarachi, Analitik)*
- **Telegram Mini App (`/mini`):** https://poytaxt-mall-portal-demo.vercel.app/mini
- **Telegram bot:** [@malldemoportal_bot](https://t.me/malldemoportal_bot)
- **Live API Health Check:** https://poytaxt-mall-portal-demo-production.up.railway.app/api/health/
- **Texnik back-office (`/dev-console/`):** Django Unfold *(faqat `is_superuser` egasi uchun)*

## Skrinshotlar

### Ommaviy portal va Telegram Mini App

| Bosh sahifa | Do'konlar katalogi | Mahsulotlar va chiptalar (45) |
|---|---|---|
| ![Bosh sahifa](docs/screenshots/home.png) | ![Do'konlar katalogi](docs/screenshots/stores.png) | ![Mahsulotlar](docs/screenshots/products.png) |

| 2D qavat xaritasi | 3D bino va marshrut | Aksiyalar |
|---|---|---|
| ![2D qavat xaritasi](docs/screenshots/map-2d.png) | ![3D bino xaritasi](docs/screenshots/map-3d.png) | ![Aksiyalar](docs/screenshots/promos.png) |

### Telegram Mini App va Texnik Back-office (`/dev-console/`)

| Telegram Mini App (`/mini`) | Dev Console (Django Unfold) | Foydalanuvchi rollari |
|---|---|---|
| ![Telegram Mini App](docs/screenshots/mini-app.png) | ![Dev Console](docs/screenshots/dev-console-home.png) | ![User profiles](docs/screenshots/dev-console-users.png) |

| Analitika hodisalari |
|---|
| ![Analytics events](docs/screenshots/dev-console-analytics.png) |

## Asosiy imkoniyatlar

- **Do'konlar katalogi va aqlli qidiruv:** kategoriya, qavat, o'zbek lotin / kirill / rus tillarida transliteratsiya va trigram qidiruv, Hero live search dropdown, bosh sahifada sichqoncha va barmoq bilan suriladigan (drag-to-swipe) karusellar, 26/26 unikal do'kon muqovalari + 4 rasmli galereya hamda har kategoriyadan top-2 (`GET /api/stores/popular/`) vitrinasi
- **2D va 3D qavat xaritasi:** 3 qavatli interaktiv SVG xarita (liftlar, eskalator, WC, Dijkstra marshruti) hamda Blender GLB modellariga asoslangan 3D butiklar va savdo majmuasi ko'rinishi
- **Domenga mos katalog (45 ta taklif), aksiyalar va tadbirlar:** 2-darajali WebP rasmlar, kinoteatr chiptalari (`Seanslar va chiptalar`: 2D/3D/VIP), bolalar o'yin zonasi tariflari (`1 soat / 2 soat / Kunlik`), oshxona porsiyalari (`0.7 / 1 porsiya`), zargarlik o'lchamlari, optika xizmati, spotlight promo band va muddati o'tgan aksiyalarni avtomatik yashirish
- **Telegram bot (`aiogram 3`) va Mini App (`/mini`):** rollarga ajratilgan bot menyusi, 1-click Telegram bog'lash, HMAC-SHA256 `initData` tekshiruvi, savat va mehmon buyurtmasi (`#PX-XXXXX`), Demo Click/Payme to'lov va avtomatik qaytarish
- **Boshqaruv kabineti (`/panel`):** 4 ta rol (Admin, Kontent-menejer, Ijarachi, Analitik), moderatsiya navbati, mahsulot/qoldiq va **Variant/porsiya/tarif CRUD** (tayyor shablonlar bilan), **CSV/Excel (`.csv`, `.xlsx`) mahsulot importi**, analitika va CSV eksport
- **Texnik back-office (`/dev-console/`):** Django Unfold *(faqat `is_superuser` egasi uchun)*

## Texnologiyalar

| Qatlam | Stack |
|---|---|
| Backend & Admin | Python 3.12, Django 5, Django REST Framework, `django-unfold`, Pillow |
| Frontend & 3D | Next.js (App Router), TypeScript, Tailwind CSS, Three.js / Blender GLB |
| Bot & Mini App | aiogram 3, Telegram WebApp (`/mini`) |
| Ma'lumotlar bazasi | Neon PostgreSQL (`pg_trgm`) prod / SQLite local dev |
| Media & Hosting | Cloudflare R2, Vercel (frontend), Railway (API + bot worker) |
| Sifat & CI | GitHub Actions CI, `29/29` Django testlar, `next build` (`29/29`) |

## Hujjatlar

- [Portfolio](PORTFOLIO.md) — loyiha xulosasi, o'rganilganlar va refleksiya
- [PRD](docs/PRD.md) — mahsulot talablari va MVP doirasi
- [Research](docs/RESEARCH.md) — o'xshash loyihalar, stack va hosting tahlili
- [Architecture](docs/ARCHITECTURE.md) — tizim arxitekturasi va ma'lumotlar modeli
- [Stages](docs/STAGES.md) — rivojlanish bosqichlari (`0.1.0` → `1.22.0`)
- [Deploy](docs/DEPLOY.md) — deploy qilish va rollback qadamlari
- [Decisions](docs/decisions.md) — texnik qarorlar jurnali
- [Open Questions](docs/OPEN_QUESTIONS.md) — ochiq savollar va taxminlar
- [TODOS](TODOS.md) — joriy holat va keyingi vazifalar

## Demo kabinetga kirish (`/panel`)

Xavfsizlik qoidasiga ko'ra ochiq repoda parol saqlanmaydi:
- **Lokal ishga tushirishda:** `backend/.venv/Scripts/python backend/manage.py seed_demo_panel` buyrug'i 4 ta rol uchun demo akkauntlarni (`demo_admin`, `demo_manager`, `demo_tenant`, `demo_analyst`) yaratadi.
- **Jonli sayt (`/panel`) uchun:** tekshiruvchi (mentor) login-parollari topshirish formasida yoki Telegram orqali taqdim etiladi (eganing `is_superuser` akkaunti yashirilgan va cheklangan).

## Talab qilingan sirlar (`.env`)

Kodda va Git tarixida parol, token yoki API kalit saqlanmaydi. Barcha sirlar `.env` (gitignore) va hosting `Variables` bo'limida saqlanadi; namuna shablon — [`.env.example`](.env.example) (qiymatlarsiz).

- **Backend (majburiy / maxfiy):** `DJANGO_SECRET_KEY`, `DATABASE_URL` (Neon PostgreSQL), `TELEGRAM_BOT_TOKEN` (bot worker va Mini App HMAC tekshiruvi uchun), `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` / `R2_BUCKET_NAME` / `R2_ENDPOINT_URL` (Cloudflare R2 media).
- **Frontend (ochiq, sir emas):** `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL` (`NEXT_PUBLIC_*` brauzerga tushadi, shuning uchun ularga hech qachon sir yozilmaydi).

## Ma'lum cheklovlar (Portfolio Demo)

- **Admin 2FA (TZ §7):** portfolio demo doirasidan tashqarida qoldirilgan; real production bosqichida qo'shiladi. *(CSV/Excel `.csv` va `.xlsx` mahsulot importi `/panel/stores` hamda `POST /api/panel/import/products/` orqali tayyor.)*
- **Telegram bot rejimi:** Railway doimiy workerda ishlagani uchun `long polling` ishlatilgan (`docs/decisions.md`); Mini App `initData` esa serverda `HMAC-SHA256` orqali tekshiriladi (`/api/auth/telegram/webapp-verify/`).
- **SEO:** `sitemap.xml`, `robots.txt`, OpenGraph va `ShoppingCenter` JSON-LD qo'shilgan; mobil Lighthouse o'lchovi alohida keyingi audit sifatida qoldirilgan.
- **Media va to'lovlar:** demo suratlar, 3D modellar va Demo Click/Payme simulyatsiyasi ishlatilgan (real shaxsiy ma'lumotlar saqlanmaydi).

## Ishga tushirish

### Backend (Django + DRF)

```bash
python -m venv backend/.venv
backend/.venv/Scripts/pip install -r backend/requirements.txt
backend/.venv/Scripts/python backend/manage.py migrate
backend/.venv/Scripts/python backend/manage.py seed_demo
backend/.venv/Scripts/python backend/manage.py runserver
```

Asosiy endpointlar:
- `GET http://127.0.0.1:8000/api/health/`
- `GET http://127.0.0.1:8000/api/floors/`
- `GET http://127.0.0.1:8000/api/categories/`
- `GET http://127.0.0.1:8000/api/stores/?q=оёқ`
- `GET http://127.0.0.1:8000/api/stores/atelier-nur/`
- `GET http://127.0.0.1:8000/api/promos/`

Testlar va hujjatlar tekshiruvi:

```bash
backend/.venv/Scripts/python backend/manage.py test apps
python scripts/docs_check.py
```

### Frontend (Next.js + Tailwind)

```bash
npm --prefix frontend install
npm --prefix frontend run dev
```

### Telegram bot (aiogram 3)

`.env` fayliga `TELEGRAM_BOT_TOKEN=<sizning_tokeningiz>` va `PUBLIC_WEB_URL=http://localhost:3000` qo'shib, ishga tushiring:

```bash
backend/.venv/Scripts/python backend/manage.py run_bot
```

Brauzerda oching: `http://localhost:3000` (backend `http://127.0.0.1:8000` da ishlab turishi kerak).

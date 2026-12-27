<h1 align="center">«Poytaxt» Savdo Majmuasi — Raqamli Portal</h1>

<p align="center">
  Toshkentdagi savdo majmuasi uchun interaktiv do'konlar katalogi, 2D/3D qavat xaritasi, aksiyalar, Telegram bot/Mini App va 4 rolli boshqaruv portali.<br>
  <sub>Versiya 1.22.0 · Web + Telegram Mini App + Bot · Django 5 / DRF · Next.js 15 · Three.js · aiogram 3</sub>
</p>

<p align="center">
  <a href="https://poytaxt-mall-portal-demo.vercel.app"><b>Live demo</b></a> ·
  <a href="https://poytaxt-mall-portal-demo.vercel.app/panel">Boshqaruv paneli (/panel)</a> ·
  <a href="https://t.me/malldemoportal_bot">Telegram bot</a> ·
  <a href="#part-2-for-engineers"><b>For engineers</b></a>
</p>

---

# Part 1: mahsulot

## Muammo va yechim

Katta savdo majmuasiga kelgan tashrifchi ko'pincha kerakli do'kon qaysi qavatda ekanini topolmaydi, o'zbek/rus/kirill yozuvlari aralashgani uchun qidiruv ishlamaydi, do'kon egalari esa aksiyalar va mahsulot qoldiqlarini tez yangilay olmaydi.

**«Poytaxt» Raqamli Portali** bu muammoni yagona tizimda hal qiladi: tashrifchi uyda turib ham 26 ta do'konni 2D/3D xaritada ko'radi, eng qisqa marshrutni oladi, mahsulot/chipta/taom buyurtma qiladi; ijarachilar va kontent-menejerlar esa `/panel` hamda Telegram bot orqali katalog, variantlar, aksiyalar va moderatsiyani boshqaradi.

## Jonli havolalar

- **Live Frontend:** https://poytaxt-mall-portal-demo.vercel.app
- **Boshqaruv kabineti (`/panel`):** https://poytaxt-mall-portal-demo.vercel.app/panel *(4 ta rol: Admin, Kontent-menejer, Ijarachi, Analitik)*
- **Telegram Mini App (`/mini`):** https://poytaxt-mall-portal-demo.vercel.app/mini
- **Telegram bot:** [@malldemoportal_bot](https://t.me/malldemoportal_bot)
- **Live API Health Check:** https://poytaxt-mall-portal-demo-production.up.railway.app/api/health/
- **Texnik back-office (`/dev-console/`):** Django Unfold *(faqat `is_superuser` egasi uchun)*

## Skrinshotlar

### Ommaviy portal (26 ta unikal do'kon, 45 ta taklif, 2D/3D xarita)

| Bosh sahifa | Do'konlar katalogi (26/26 unikal) | Mahsulotlar va chiptalar (45) |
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

- **Do'konlar katalogi va aqlli qidiruv:** o'zbek lotin / kirill / rus transliteratsiyasi + PostgreSQL `pg_trgm` trigram qidiruv, Hero live search dropdown, sichqoncha va barmoq bilan suriladigan (drag-to-swipe) karusellar, **26/26 unikal 2-tier WebP do'kon muqovalari** + do'kon sahifasida 4 rasmli galereya va `GET /api/stores/popular/` vitrinasi.
- **2D va 3D qavat xaritasi:** 3 qavatli interaktiv SVG xarita (liftlar, eskalatorlar, WC, Dijkstra marshruti) hamda Blender GLB modellariga asoslangan 3D butiklar va savdo majmuasi ko'rinishi.
- **Domenga mos katalog (45 ta taklif), aksiyalar va tadbirlar:** kinoteatr (`Seanslar va chiptalar`: 2D/3D/VIP + kombo), bolalar o'yin zonasi (`Tariflar va chiptalar`: 1 soat / 2 soat / Kunlik + master-klass), oshxonalar (`Menyu va narxlar`: 0.7 / 1 porsiya, biznes-lanch), zargarlik (`16–18` o'lcham), optika (`Ko'z tekshiruvi`), spotlight promo band va muddati o'tgan aksiyalarni avtomatik yashirish.
- **Telegram bot (`aiogram 3`) va Mini App (`/mini`):** rollarga ajratilgan bot menyusi, 1-click Telegram bog'lash, server tomonida `HMAC-SHA256` `initData` tekshiruvi, savat va mehmon buyurtmasi (`#PX-XXXXX`), Demo Click/Payme to'lov va avtomatik qaytarish.
- **Boshqaruv kabineti (`/panel`):** 4 ta rol (Admin, Kontent-menejer, Ijarachi, Analitik), moderatsiya navbati, **CSV/Excel (`.csv`, `.xlsx`) mahsulot importi**, **Ijarachi kabinetida Variant/porsiya/tarif CRUD** (tayyor shablonlar bilan), analitika va CSV eksport.

## Demo kabinetga kirish (`/panel`)

Xavfsizlik qoidasiga ko'ra ochiq repoda parol saqlanmaydi:
- **Lokal ishga tushirishda:** `backend/.venv/Scripts/python backend/manage.py seed_demo_panel` buyrug'i 4 ta rol uchun demo akkauntlarni yaratadi.
- **Jonli sayt (`/panel`) tekshiruvi:** 4 rolli demo kirish ma'lumotlari topshirish formasida (yopiq Issue) berilgan. Production muhitda **`DEMO_SANDBOX_MODE`** yoqilgan: demo akkauntlarda parolni o'zgartirish, demo rollarni o'chirish va spam yaratish (har 24 soatda 2 ta so'rov/do'kon/aksiya, 4 ta variant) bloklanadi; eganing `is_superuser` akkaunti alohida yashirilgan.

---

# Part 2: for engineers

## Arxitektura va komponentlar

- **Backend API & Admin** (`backend/`): Python 3.12, Django 5, Django REST Framework, `django-unfold` (`/dev-console/`), Pillow WebP optimizatsiya, stdlib CSV/XLSX importer (`apps/accounts/importers.py`), `DEMO_SANDBOX_MODE` himoyasi, `30/30` unit testlar.
- **Frontend & 3D** (`frontend/`): Next.js 15 (App Router), TypeScript, Tailwind CSS, Three.js + Blender GLB 3D butiklar (`public/models/`), 2-tier WebP rasmlar (`public/images/`), SEO (`sitemap.xml`, `robots.txt`, JSON-LD), `29/29` static/dynamic build, **`10/10` Playwright E2E smoke & contract suite** (`frontend/e2e/smoke.mjs`).
- **Telegram Bot & Mini App** (`backend/apps/bot/`, `frontend/src/app/mini/`): `aiogram 3` long-polling worker + Telegram WebApp SDK + `HMAC-SHA256` `initData` tekshiruvi (`/api/auth/telegram/webapp-verify/`).
- **Infratuzilma & CI** (`.github/workflows/ci.yml`): Neon PostgreSQL (`pg_trgm`) prod / SQLite local, Cloudflare R2 media, Vercel (frontend), Railway (API + bot worker), GitHub Actions CI.

## Talab qilingan sirlar (`.env`)

Kodda va Git tarixida parol, token yoki API kalit saqlanmaydi. Barcha sirlar `.env` (gitignore) va hosting `Variables` bo'limida saqlanadi; namuna shablon — [`.env.example`](.env.example).

- **Backend (maxfiy):** `DJANGO_SECRET_KEY`, `DATABASE_URL` (Neon PostgreSQL), `TELEGRAM_BOT_TOKEN`, `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` / `R2_BUCKET_NAME` / `R2_ENDPOINT_URL`.
- **Backend (ixtiyoriy):** `DEMO_SANDBOX_MODE` (`DJANGO_DEBUG=False` bo'lganda avtomatik `True`).
- **Frontend (ochiq, sir emas):** `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL`.

## Lokal ishga tushirish

### 1. Backend (Django + DRF)

```bash
cp .env.example .env
python -m venv backend/.venv
backend/.venv/Scripts/pip install -r backend/requirements.txt
backend/.venv/Scripts/python backend/manage.py migrate
backend/.venv/Scripts/python backend/manage.py seed_demo
backend/.venv/Scripts/python backend/manage.py seed_demo_panel
backend/.venv/Scripts/python backend/manage.py runserver
```

### 2. Frontend (Next.js + Tailwind)

```bash
npm --prefix frontend install
npm --prefix frontend run dev
```

Brauzerda oching: `http://localhost:3000` (API: `http://127.0.0.1:8000/api/health/`).

### 3. Telegram bot (ixtiyoriy)

`.env` ga `TELEGRAM_BOT_TOKEN` va `PUBLIC_WEB_URL=http://localhost:3000` qo'shib ishga tushiring:

```bash
backend/.venv/Scripts/python backend/manage.py run_bot
```

### 4. Testlar va sifat tekshiruvi

- **Backend (`30/30`):** modellar, transliteratsiya qidiruv, RBAC (4 rol), moderatsiya, CSV/XLSX import, Telegram `initData` HMAC, variant CRUD va `DEMO_SANDBOX_MODE`.
- **Frontend (`29/29` build + `10/10` Playwright E2E):** jonli API health/versiya, 0 JS xato va 0 siniq rasm, kirill qidiruv (`оёқ`), `26/26` unikal do'kon rasmi, `1→2→3` qavat tartibi, savat, muddati tugamagan aksiyalar, `UZ↔RU` + SEO, `390×844` mobil `0px` overflow hamda `/panel` RBAC/`DEMO_SANDBOX_MODE`.

```bash
backend/.venv/Scripts/python backend/manage.py test apps
npm --prefix frontend run build
npm --prefix frontend run test:e2e
python scripts/docs_check.py
```

## Deploy va Rollback

Batafsil deploy qo'llanmasi va rollback qadamlari: [docs/DEPLOY.md](docs/DEPLOY.md).

## Ma'lum cheklovlar (Portfolio Demo)

- **Admin 2FA (TZ §7):** portfolio demo doirasidan tashqarida qoldirilgan; real production bosqichida qo'shiladi.
- **Telegram bot rejimi:** Railway doimiy workerda ishlagani uchun `long polling` ishlatilgan (`docs/decisions.md`).
- **Media va to'lovlar:** demo suratlar, 3D modellar va Demo Click/Payme simulyatsiyasi ishlatilgan (real shaxsiy ma'lumotlar saqlanmaydi).

## Hujjatlar

[PRD](docs/PRD.md) · [Research](docs/RESEARCH.md) · [Architecture](docs/ARCHITECTURE.md) · [Stages](docs/STAGES.md) · [Decisions](docs/decisions.md) · [Open Questions](docs/OPEN_QUESTIONS.md) · [Deploy](docs/DEPLOY.md) · [Changelog](CHANGELOG.md) · [Portfolio](PORTFOLIO.md) · [TODOS](TODOS.md)

<sub>Built with the Mohirdev end-to-end template, see guide/README.md.</sub>

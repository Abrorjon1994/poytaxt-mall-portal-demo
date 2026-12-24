# «Poytaxt» Savdo Majmuasi — Raqamli Portal

> Toshkentdagi savdo majmuasi uchun interaktiv do'konlar katalogi, qavat xaritasi, aksiyalar vitrinasi va Telegram bot portali (Portfolio MVP).

## Holat

- **Versiya:** `1.21.4` (Phase 5 Ship tugallandi — Vercel + Railway + Neon PostgreSQL + Cloudflare R2 + GitHub Actions CI jonli ishlamoqda)
- **Live Frontend:** https://poytaxt-mall-portal-demo.vercel.app
- **Boshqaruv kabineti (`/panel`):** https://poytaxt-mall-portal-demo.vercel.app/panel *(4 ta rol: Admin, Kontent-menejer, Ijarachi, Analitik)*
- **Telegram Mini App (`/mini`):** https://poytaxt-mall-portal-demo.vercel.app/mini
- **Live API Health Check:** https://poytaxt-mall-portal-demo-production.up.railway.app/api/health/
- **Texnik back-office (`/dev-console/`):** Django Unfold *(faqat `is_superuser` egasi uchun)*

## Asosiy imkoniyatlar (MVP)

- **Do'konlar katalogi va aqlli qidiruv:** kategoriya, qavat va o'zbek lotin / kirill / rus tillarida qidiruv
- **Interaktiv SVG qavat xaritasi:** do'konlarni ranglab ajratish, zoom/pan, katalogdan xaritaga bog'lanish
- **Aksiyalar vitrinasi:** muddati o'tgan aksiyalarni avtomatik yashirish
- **Admin panel va moderatsiya:** rollar, ijarachi o'zgarishlarini tasdiqlash va audit jurnali
- **Telegram bot (`aiogram 3`):** xaridorlar uchun qidiruv + ijarachilar uchun kontent yuborish

## Texnologiyalar

| Qatlam | Stack |
|---|---|
| Backend & Admin | Python 3.12, Django 5, Django REST Framework |
| Frontend | Next.js (App Router), TypeScript, Tailwind CSS |
| Bot | aiogram 3 |
| Ma'lumotlar bazasi | PostgreSQL (`pg_trgm`) prod / SQLite local dev |

## Hujjatlar

- [PRD](docs/PRD.md) — mahsulot talablari va MVP doirasi
- [Research](docs/RESEARCH.md) — o'xshash loyihalar, stack va hosting tahlili
- [Architecture](docs/ARCHITECTURE.md) — tizim arxitekturasi va ma'lumotlar modeli
- [Stages](docs/STAGES.md) — rivojlanish bosqichlari (0.1.0 → 0.5.0)
- [Decisions](docs/decisions.md) — texnik qarorlar jurnali
- [Open Questions](docs/OPEN_QUESTIONS.md) — ochiq savollar va taxminlar
- [TODOS](TODOS.md) — joriy holat va keyingi vazifalar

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
backend/.venv/Scripts/python backend/manage.py test apps.directory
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

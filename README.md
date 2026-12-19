# «Poytaxt» Savdo Majmuasi — Raqamli Portal

> Toshkentdagi savdo majmuasi uchun interaktiv do'konlar katalogi, qavat xaritasi, aksiyalar vitrinasi va Telegram bot portali (Portfolio MVP).

## Holat

- **Versiya:** `0.0.0` (Phase 3 Planning yakunlandi; Stage 1 Backend boshlanmoqda)
- **Live URL:** _(Phase 5 Ship da qo'shiladi)_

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

_(Stage 1 va Stage 2 kodlari yozilgach bu bo'lim aniq buyruqlar bilan to'ldiriladi.)_

Hujjatlar formatini tekshirish:

```bash
python scripts/docs_check.py
```

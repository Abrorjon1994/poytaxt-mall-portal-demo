# Rivojlanish bosqichlari (Stages)

> Pilot MVP: 1-qavat, 12 ta demo do'kon, aksiyalar, interaktiv SVG xarita va Telegram bot.
> Har bosqich oxirida: testlar, `VERSION` bump, `CHANGELOG.md`, `python scripts/docs_check.py`, `git tag`.

## Stage 1 — Django + DRF Backend Core · 0.1.0
**Maqsad:** Ishlaydigan REST API, lotin/kirill qidiruv, demo ma'lumotlar va Django Admin paneli.
**Vazifalar:**
- [ ] `backend/` Django 5 + DRF loyihasini sozlash (`.env.example`, CORS, throttling, `GET /api/health/`)
- [ ] Modellar: `Floor`, `Category`, `Store`, `Promotion`, `ModerationRequest`, `AuditLog`
- [ ] O'zbek kirill → lotin transliteratsiya moduli va `search_text` avtomatik to'ldirish
- [ ] Public REST API: `/api/floors/`, `/api/categories/`, `/api/stores/` (qidiruv + filtr), `/api/stores/<slug>/`, `/api/promos/` (faol aksiyalar)
- [ ] Pilot demo seed buyrug'i (`python manage.py seed_demo`): 1-qavat, 6 kategoriya, 12 do'kon, 5 aksiya
- [ ] Django Admin sozlash (moderatsiya harakatlari + audit log) va unit/API testlar
**Tayyor deb hisoblanadi (Definition of Done):**
- [ ] `python manage.py test` 100% o'tadi (qidiruv, filtr, muddati o'tgan aksiya, `/api/health/`)
- [ ] `seed_demo` ishlaydi va barcha endpointlar JSON qaytaradi
- [ ] `VERSION = 0.1.0`, `CHANGELOG.md` yangilandi, `git tag -a v0.1.0`

## Stage 2 — Next.js Public Web App (Mobile + Desktop) · 0.2.0
**Maqsad:** C · Minimal tuzilmasi + A · Klassik ranglarida zamonaviy, responsive (360px+) UZ/RU sayt.
**Vazifalar:**
- [ ] `frontend/` Next.js + TypeScript + Tailwind loyihasi va design tokens (`#1A212F`, `#95594A`, `#BC7D6B`, `#F7F2F0`, `Cormorant Garamond` + `Jost`)
- [ ] Header/Nav (mobile + desktop), UZ/RU til almashtirgich, API ulanish (`lib/api.ts`)
- [ ] Bosh sahifa (`/`): hero, ish vaqti, darhol ko'rinadigan qidiruv, kategoriyalar, faol aksiyalar
- [ ] Do'konlar katalogi (`/stores`): lotin/kirill qidiruv, kategoriya/qavat/aksiya filtrlari, "Xaritada ko'rish" havolasi
- [ ] Do'kon kartochkasi (`/stores/[slug]`) va Aksiyalar sahifasi (`/promos`) + Biz haqimizda (`/about`)
- [ ] UI sifat tekshiruvi: matn kesilmasligi, WCAG 4.5:1 kontrast, 360px + 1280px ko'rinish
**Tayyor deb hisoblanadi (Definition of Done):**
- [ ] `npm run build` xatosiz o'tadi
- [ ] Frontend real Django API dan ma'lumot oladi, UZ/RU va qidiruv ishlaydi
- [ ] `VERSION = 0.2.0`, `CHANGELOG.md` yangilandi, `git tag -a v0.2.0`

## Stage 3 — Interactive SVG Floor Map · 0.3.0
**Maqsad:** Katalog va do'kon kartochkasiga bog'langan interaktiv qavat xaritasi (`/map`).
**Vazifalar:**
- [ ] 1-qavat uchun toza SVG reja (`zone_id` = `A-01`..`A-12`, kirish eshigi, atrium, lift/eskalator, hojatxona belgilari)
- [ ] Zonani bosish, ranglab ajratish, URL query (`/map?floor=1&store=A-04`) bilan ochish
- [ ] Xarita ichida to'g'ri joylashgan zoom (`+` / `-` / reset) va pan boshqaruvi
- [ ] Tanlangan do'kon paneli (aloqa, Telegram, kartochkaga o'tish) + Should: Dijkstra qisqa yo'l marshruti
**Tayyor deb hisoblanadi (Definition of Done):**
- [ ] Mobilda (360px) va desktopda xarita silliq ishlaydi, do'kon tanlash sinxron
- [ ] `VERSION = 0.3.0`, `CHANGELOG.md` yangilandi, `git tag -a v0.3.0`

## Stage 4 — Telegram Bot (aiogram 3) · 0.4.0
**Maqsad:** Xaridorlar uchun do'kon/aksiya qidiruvi va ijarachilar uchun moderatsiyali kontent yuborish.
**Vazifalar:**
- [ ] Xaridor menyusi: til (UZ/RU), do'kon qidirish, kategoriyalar, aksiyalar, manzil/ish vaqti, "Xaritada ko'rish" havolasi
- [ ] Ijarachi rejimi (Telegram ID orqali): yangi aksiya yoki do'kon yangilanishini `ModerationRequest` ga yuborish
- [ ] Bot handlerlari uchun testlar
**Tayyor deb hisoblanadi (Definition of Done):**
- [ ] Bot Django bazasi bilan ishlaydi, ijarachi yuborgan so'rov Admin moderatsiya navbatiga tushadi
- [ ] `VERSION = 0.4.0`, `CHANGELOG.md` yangilandi, `git tag -a v0.4.0`

## Stage 5 — Analytics, Security & Deploy · 0.5.0
**Maqsad:** Asosiy analitika, xavfsizlik tekshiruvi va live deploy (Phase 5 Ship).
**Vazifalar:**
- [ ] `AnalyticsEvent` yozish (qidiruv, kartochka ko'rish, aloqa bosish) va Admin hisobot sahifasi
- [ ] Deploy: Vercel (FE) + Railway (BE+Bot) + Neon (PostgreSQL) + `docs/DEPLOY.md` (rollback bilan)
**Tayyor deb hisoblanadi (Definition of Done):**
- [ ] Live URL ishlaydi, `GET /api/health/` 200 qaytaradi
- [ ] `VERSION = 0.5.0`, `CHANGELOG.md`, `README.md` live havola bilan yangilandi, `git tag -a v0.5.0`

## Post-MVP Roadmap (v1.x — 2-bosqich kengayish)
- [ ] **3D vizualizatsiya:** 3 qavatli izometrik / 3D savdo markazi xaritasi (Three.js / React Three Fiber)
- [ ] **Virtual butik & 360° sfera:** do'kon va atrium uchun 360° panorama ko'rish (Pannellum / Photo Sphere Viewer)
- [ ] **Dron video va umumiy videolar:** bosh sahifa hero dron videosi va do'kon video-turlar (Cloudflare R2 + lazy streaming)
- [ ] **Telegram HTML Widgets / Mini App** va AI kartochka to'ldirish (F18)


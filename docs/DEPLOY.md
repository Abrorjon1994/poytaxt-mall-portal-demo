# Deploy va Rollback Qo'llanmasi

> Faza 5 (Ship) — Portfolio MVP (`0.5.0`) ni bepul / $5 gacha byudjetda joylashtirish va kerak bo'lganda oldingi versiyaga qaytarish.

## 1. Tavsiya etilgan hosting arxitekturasi

| Qism | Xizmat | Taxminiy narx |
|---|---|---|
| Next.js Frontend (`frontend/`) | Vercel Hobby | $0 (notijorat portfolio) |
| Django API + Admin (`backend/`) | Railway Hobby | $5/oy (ichida $5 resurs) |
| Telegram Bot (`run_bot`) | Railway (alohida worker service) | Railway $5 krediti ichida |
| PostgreSQL (`pg_trgm`) | Neon Free | $0 (1 GB) |

## 2. Environment variables checklist

`.env` fayl hech qachon git'ga kirmaydi. Hosting panelida quyidagi o'zgaruvchilarni kiriting:

**Backend & Bot (Railway):**
- `DJANGO_SECRET_KEY` — kuchli tasodifiy kalit
- `DJANGO_DEBUG=False`
- `DJANGO_ALLOWED_HOSTS=<sizning-api-domeningiz>.up.railway.app`
- `DATABASE_URL=postgresql://...` (Neon ulanish manzili)
- `CORS_ALLOWED_ORIGINS=https://<sizning-sayt>.vercel.app`
- `PUBLIC_WEB_URL=https://<sizning-sayt>.vercel.app`
- `TELEGRAM_BOT_TOKEN=<BotFather_token>`

**Frontend (Vercel):**
- `NEXT_PUBLIC_API_URL=https://<sizning-api-domeningiz>.up.railway.app`

## 3. Deploy qadamlari

### A. PostgreSQL (Neon)
1. Neon da yangi loyiha yarating va `DATABASE_URL` ni nusxalang.

### B. Django API + Bot (Railway)
1. GitHub repozitoriyni Railway ga ulang (Root Directory: `backend`).
2. Start command (API):
   ```bash
   python manage.py migrate && python manage.py seed_demo && python manage.py runserver 0.0.0.0:$PORT
   ```
   *(Real production uchun `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT` ishlating.)*
3. Bot uchun ikkinchi service qo'shing (xuddi shu repo & env):
   ```bash
   python manage.py run_bot
   ```
4. Tekshiruv: `https://<api-domain>/api/health/` → `{"status": "ok", "version": "0.5.0"}`.

### C. Next.js Frontend (Vercel)
1. GitHub repozitoriyni Vercel ga ulang (Root Directory: `frontend`).
2. `NEXT_PUBLIC_API_URL` ni Railway API HTTPS URL ga o'rnating.
3. Deploy tugagach, Railway dagi `CORS_ALLOWED_ORIGINS` va `PUBLIC_WEB_URL` ni yangi Vercel HTTPS manziliga moslang.
4. Tekshiruv: `/`, `/stores`, `/map`, `/qr`, `/promos` sahifalari va Telegram botdagi **"Xaritada ko'rish"** inline tugmasi ishlashini tekshiring.

## 4. Rollback (oldingi ishlaydigan versiyaga qaytish)

Deploy xato bersa yoki yangi versiyada jiddiy bug chiqsa:

1. **Vercel (Frontend):**
   Deployments → oxirgi barqaror (`Ready`) deployment → **`...` → Promote to Production**.
2. **Railway (Backend / Bot):**
   Deployments → oxirgi barqaror deployment → **`Redeploy` / `Rollback`**.
3. **Git orqali aniq tegga qaytish:**
   ```bash
   git checkout v0.4.1
   ```
   yoki yangi rollback branch/commit yarating (`git revert <commit_hash>`) va push qiling.
4. **Tekshiruv:** rollback dan keyin `GET /api/health/` va asosiy `/` hamda `/map` sahifalarini qayta tekshiring.

## 5. Production eslatma (O'zbekiston)

Portfolio demo faqat o'ylab topilgan ma'lumotlar bilan xorijiy bepul hostingda ishlaydi. Haqiqiy buyurtmachi va real fuqarolar ma'lumotlari uchun ZRU-547 qonuniga muvofiq O'zbekiston hududidagi server va yurist tekshiruvi talab etiladi (`docs/OPEN_QUESTIONS.md` #21).

# Deploy va Rollback Qo'llanmasi

> Faza 5 (Ship) — Poytaxt Mall Portal (`1.21.4`) ni bepul / $5 gacha byudjetda joylashtirish va kerak bo'lganda oldingi versiyaga qaytarish.

## 1. Hosting arxitekturasi

| Qism | Xizmat | Taxminiy narx |
|---|---|---|
| Next.js Frontend (`frontend/`) | Vercel Hobby | $0 (notijorat portfolio) |
| Django API + Dev Console (`backend/`) | Railway Hobby | $5/oy (ichida $5 resurs) |
| Telegram Bot (`run_bot`) | Railway (alohida worker service) | Railway $5 krediti ichida |
| PostgreSQL (`pg_trgm`) | Neon Free | $0 (1 GB) |
| Rasmlar / Media (`MEDIA_ROOT`) | Cloudflare R2 | $0 (10 GB free tier) |

## 2. Environment variables checklist

`.env` fayl hech qachon git'ga kirmaydi. Hosting panelida quyidagi o'zgaruvchilarni kiriting (namuna: `.env.example`).

**Backend API & Bot (Railway):**
- `DJANGO_SECRET_KEY` — 50+ belgili kuchli tasodifiy kalit (`python -c "import secrets; print(secrets.token_urlsafe(50))"`)
- `DJANGO_DEBUG=False`
- `DJANGO_ALLOWED_HOSTS=<sizning-api-domeningiz>.up.railway.app`
- `DJANGO_HSTS_SECONDS=3600` *(jonli HTTPS bir necha kun barqaror ishlagach `31536000` ga ko'tariladi)*
- `DATABASE_URL=postgresql://...` *(Neon ulanish manzili)*
- `CORS_ALLOWED_ORIGINS=https://<sizning-sayt>.vercel.app`
- `CSRF_TRUSTED_ORIGINS=https://<sizning-api-domeningiz>.up.railway.app,https://<sizning-sayt>.vercel.app`
- `PUBLIC_WEB_URL=https://<sizning-sayt>.vercel.app`
- `TELEGRAM_BOT_TOKEN=<BotFather_token>`
- `TELEGRAM_BOT_USERNAME=<bot_username>` *(belgisiz `@`)*

**Cloudflare R2 (Railway — doimiy rasmlar saqlash uchun):**
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET_NAME`
- `R2_ENDPOINT_URL=https://<account-id>.r2.cloudflarestorage.com`
- `R2_PUBLIC_URL=https://<public-r2-domain>` *(masalan `pub-xxx.r2.dev` yoki custom domen)*

**Frontend (Vercel):**
- `NEXT_PUBLIC_API_URL=https://<sizning-api-domeningiz>.up.railway.app`

> Eslatma: `NEXT_PUBLIC_` prefiksli o'zgaruvchilar brauzerga tushadi — ularga hech qachon maxfiy kalit qo'ymang.

## 3. Deploy qadamlari

### A. GitHub push (CI tekshiruvi)
1. Yangi repo yarating (GitHub'da) va mahalliy repozitoriyni ulang:
   ```powershell
   git remote add origin <GITHUB_REPO_URL>
   git push -u origin main --tags
   ```
2. GitHub Actions CI yashil bo'lishini kuting (23/23 Django test + `next build`).

### B. PostgreSQL (Neon)
1. Neon'da yangi loyiha yarating va `DATABASE_URL` ni nusxalang.

### C. Cloudflare R2 (media storage)
1. Cloudflare Dashboard → R2 → yangi bucket yarating.
2. Public access (`r2.dev` yoki custom domen) ni yoqing va `R2_PUBLIC_URL` ni oling.
3. Bucket uchun Read & Write S3 API token yarating va `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_ENDPOINT_URL` ni saqlang.

### D. Django API + Bot (Railway)
1. GitHub repozitoriyni Railway'ga ulang (**Root Directory:** `backend`).
2. 2-bo'limdagi barcha env o'zgaruvchilarni kiriting.
3. **API service** start command (`whitenoise` statik fayllar + `gunicorn`):
   ```bash
   python manage.py migrate && python manage.py collectstatic --noinput && python manage.py seed_demo && gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 2
   ```
   *(Health check path: `/api/health/` — `SECURE_REDIRECT_EXEMPT` ichida bo'lgani uchun ichki HTTP'da ham `200 OK` qaytaradi.)*
4. **Bot service** (xuddi shu repo va env bilan alohida worker):
   ```bash
   python manage.py run_bot
   ```
5. Tekshiruv:
   - `https://<api-domain>/api/health/` → `200 OK` (`{"status": "ok", "version": "1.21.4", "database": "ok"}` yoki shunga o'xshash DB tekshiruv javobi).
   - `python manage.py check --deploy` bilan Railway env'da `W004`/`W008`/`W009` yo'qligini tekshiring.

### E. Next.js Frontend (Vercel)
1. GitHub repozitoriyni Vercel'ga ulang (**Root Directory:** `frontend`).
2. `NEXT_PUBLIC_API_URL` ni Railway API HTTPS URL'iga o'rnating.
3. Deploy tugagach, Railway'dagi `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS` va `PUBLIC_WEB_URL` ni aniq Vercel HTTPS domeniga moslang.
4. Tekshiruv: `/`, `/stores`, `/map`, `/promos`, `/products`, `/panel` va Telegram botdagi tugmalar ishlashini tekshiring.

## 4. Rollback (oldingi ishlaydigan versiyaga qaytish)

Deploy xato bersa yoki yangi versiyada jiddiy bug chiqsa:

1. **Vercel (Frontend):**
   Deployments → oxirgi barqaror (`Ready`) deployment → **`...` → Promote to Production**.
2. **Railway (Backend / Bot):**
   Deployments → oxirgi barqaror deployment → **`Redeploy` / `Rollback`**.
3. **Git orqali aniq tegga qaytish:**
   ```bash
   git checkout v1.21.4
   ```
   yoki xatoli commitni bekor qilib push qiling (`git revert <commit_hash>`).
4. **Tekshiruv:** rollback'dan keyin `GET /api/health/` `200 OK`, `/` hamda `/map` va `/panel` sahifalarini qayta tekshiring.

## 5. Production eslatma (O'zbekiston)

Portfolio demo faqat o'ylab topilgan ma'lumotlar bilan xorijiy bepul / $5 hostingda ishlaydi. Haqiqiy buyurtmachi va real fuqarolar ma'lumotlari uchun ZRU-547 qonuniga muvofiq O'zbekiston hududidagi server va yurist tekshiruvi talab etiladi (`docs/OPEN_QUESTIONS.md`).

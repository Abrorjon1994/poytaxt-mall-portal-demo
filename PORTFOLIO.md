# Portfolio: «Poytaxt» Savdo Majmuasi — Raqamli Portal

> Bu faylni **o'zingiz** yozasiz. AI faqat savol beradi va matnni silliqlashga yordam beradi.
> Ish beruvchi "nima qurdingiz?" emas, "**nimani o'rgandingiz va qanday fikrlaysiz?**" deb qiziqadi.

## 1. Bir jumlada
Savdo markazi tashrifchilari, do'kon egalari, savdo markazi egalari va kontent-menejerlar uchun portal: uyda turib ham savdo markazini 2D va 3D ko'rinishda ko'rish, har bir do'konga qanday borishni topish, tashrifchilarni jalb qilish va onlayn buyurtma berish imkonini beradi.

## 2. Havolalar
- Jonli sayt: https://poytaxt-mall-portal-demo.vercel.app
- Boshqaruv kabineti (`/panel`): https://poytaxt-mall-portal-demo.vercel.app/panel
- Telegram Mini App (`/mini`): https://poytaxt-mall-portal-demo.vercel.app/mini
- Telegram bot: https://t.me/malldemoportal_bot (`@malldemoportal_bot`)
- Live API Health Check: https://poytaxt-mall-portal-demo-production.up.railway.app/api/health/
- Repo: https://github.com/Abrorjon1994/poytaxt-mall-portal-demo
- Dizayn (mockuplar): `docs/design/`
- Demo video (1–2 daqiqa): _(ixtiyoriy — hali yozilmagan)_

## 3. Mening rolim va jarayon
Loyihani brainstorm bosqichidan boshlab jonli deploygacha olib bordim:
- **Buyurtmachi xabarlari tahlili:** mijozning 3 ta transkriptini tahlil qilib, noaniq va qarama-qarshi joylarni `docs/OPEN_QUESTIONS.md` ga chiqardim.
- **Talablarni aniqlashtirish va tuzatish:** 2-aylana brainstormda oldingi noaniq javobimni o'zim tuzatib, marketplace, admin boshqaruv va yo'nalish marshruti kerakligini belgiladim (`PRD v0.1`).
- **Rasmiy TZ bilan solishtirish:** `DIGITAL_TZ_UZ_RU.docx` ni tekshirib, 12 ta ochiq savolni yopdim (`PRD v0.2`) va `tcmall.uz` uslubida Telegram Mini App uchun 3 ta dizayn yo'nalishi tanlab oldim.
- Keyingi bosqichlarda: texnologiyalar tadqiqoti (`docs/RESEARCH.md`), arxitektura va bosqichma-bosqich qurish (`0.1.0` → `1.21.4`), hamda Vercel + Railway + Neon + Cloudflare R2 da deploy va CI.

## 4. Texnik qarorlar
| Qaror | Nima tanladim | Nega | Muqobil |
|---|---|---|---|
| Stack | Django 5 + DRF (backend), Next.js + Tailwind (frontend), aiogram 3 (bot) | Django ni bilardim, frontend va Telegram Mini App ni o'rganish hamda API ni qayta ishlatish uchun ajratdim | Django templates + HTMX yoki hamma narsa Next.js da |
| Ma'lumotlar bazasi | Neon PostgreSQL (`pg_trgm`) prod / SQLite local | Lotin/kirill va xatoli so'rovlarni trigram qidiruv bilan topish, bepul tier | Oddiy `ILIKE` yoki alohida Meilisearch |
| Hosting & Media | Vercel (frontend) + Railway (API + bot worker) + Cloudflare R2 | Tez deploy, bot uchun doim yoqilgan worker va arzon/bepul media saqlash | Bitta VPS yoki faqat serverless |

Batafsil: `docs/decisions.md`

## 5. Nimani o'rgandim (eng muhim bo'lim)
1. **Blender va AI bilan 2D/3D ko'rinishlar** — oldin bilmasdim; AI yordamida Blender GLB modellar yaratib, saytda savdo majmuasining 2D va 3D ko'rinishlarini birlashtirishni o'rgandim.
2. **Foydalanuvchi va do'kon tomonidagi qulayliklar** — do'kon egalari va tashrifchilar uchun nimalar qulay va oson bo'lishini (qidiruv, marshrut, buyurtma, boshqaruv kabineti) o'ylab, real oqim sifatida qurishni o'rgandim.
3. **Telegram bot va Mini App sozlash** — bot va Mini App ni backend API bilan bog'lash, rollarga ajratilgan menyu va buyurtma oqimini sozlashni o'rgandim.
4. **Deploy jarayoni** — Neon PostgreSQL, Cloudflare R2, Railway (API + bot worker) va Vercel orqali loyihani jonli ishga tushirishni o'rgandim.

## 6. AI bilan qanday ishladim
- Loyiha qanchaga tushdi: ~2.5+ soat (qayd etilgan), `unknown` token / `$unknown` (`ai-log/COSTS.md`)
- Promptlar soni: 11 ta qayd etilgan (`2026-12-13`), o'rtacha baho: `3.5/5` — Clarity `4.2`, Context `3.6`, Goal `3.1`, Constraints `2.8` (`ai-log/PROGRESS.md`). Build/Ship bosqichlarida Token-Saver rejimi sababli har bir xabar alohida jurnalga yozilmagan.
- Eng yaxshi tajribam: to'g'ri va aniq ishlash orqali vaqtdan va usage/tokendan yutish mumkinligini amalda ko'rdim.
- AI xato qilgan joy va men uni qanday topdim: ko'rinishlarda (UI) va meni tushunishda ba'zida xato qildi; katta kritik xato bo'lmadi, muhokama qilib to'g'rilab bordik.

## 7. Qiyinchiliklar
Eng qiyini AI agentlarni to'g'ri ishlatish bo'ldi: boshida ortiqcha tekshiruvlar qilganim sababli ishni sekinlatib qo'ydim. Keyinchalik jarayonni soddalashtirib (Token-Saver rejimi va aniqroq vazifalar), bu muammoni hal qildim.

## 8. Keyingi qadam
Keyingi loyiha mavzusi hali aniq emas, lekin bu loyihadan keyin deyarli hamma narsani qurish mumkinligini tushundim — eng muhimi uni **to'g'ri rejalashtirish va boshqarish** (vaqt va AI usage dan yutish uchun).

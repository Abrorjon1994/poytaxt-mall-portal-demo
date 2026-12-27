# Xarajatlar (Costs)

> Har sessiya oxirida AI bitta qator qo'shadi. Oxirida loyiha qancha vaqt va pulga tushganini bilasiz:
> buyurtmachi ham, ish beruvchi ham aynan shuni so'raydi.
> Tokenlar va narx vositadan olinadi (Claude Code: `/cost` yoki `/usage`, Codex: `/status`, Gemini CLI: `/stats`).
> Noma'lum bo'lsa `unknown` yoziladi, hech qachon o'ylab topilmaydi.

| Sana | Vosita / model | Faza | Vaqt (soat) | Tokenlar (in / out) | Narx ($) | Izoh |
|---|---|---|---|---|---|---|
| 2026-12-13 | Claude Code (cloud) / Claude Opus 5.5 | 1 | 0.6 | unknown | unknown | Brainstorm 1–2, TZ tahlili, PRD v0.2. Tokenlar bulut sessiyasida ko'rinmadi |
| 2026-12-13 | Claude Code (cloud) / Claude Opus 5.5 | 1 | ~0.3 (07:58–08:17 UTC) | unknown | unknown | Telegram Mini App mockups, 3 yo'nalish |
| 2026-12-24 | Antigravity | 4–5 | unknown | unknown | unknown | v1.18.0–v1.21.4: 2-tier WebP, role-gated bot + 1-click link, HeroSearch, Jost font, motion system, 2D/3D flush escalators & wide atrium, panel image fix, 15/40 unique products |
| 2026-12-24 | Antigravity | 5 | ~0.6 (05:23–06:01) | unknown | unknown | Deploy architecture, Cloudflare R2 setup, deploy packages + settings + default_storage, DB health check, security audit, 3 medium fixes, GitHub Actions CI |
| 2026-12-24 | Antigravity / Gemini Helium (Medium) | 5 | ~0.1 (06:02–06:06) | unknown | unknown | Remaining 2 audit items resolved: localStorage auth decision in `docs/decisions.md`, `SECURE_SSL_REDIRECT` (health exempt) + `SECURE_HSTS_SECONDS=3600` (`DJANGO_HSTS_SECONDS`) in `settings.py` & `.env.example`; 23/23 tests + `check --deploy` OK |
| 2026-12-24 | Antigravity / Gemini Helium (Medium) | 5 | ~0.9 (06:07–11:00, hands-on deploy) | unknown | unknown | Phase 5 Ship complete: updated `docs/DEPLOY.md`, pushed repo + tags to GitHub (CI green), deployed Neon + R2 + Railway API & bot + Vercel frontend, fixed `healthcheck.railway.app` host, verified live site in browser, restricted Admin creation to owner superuser & hid owner from list, added show password + remember me, fixed Unfold `UserAdmin` + `Admin` label, updated `README.md` live URLs (24/24 tests OK) |
| 2026-12-24–25 | Antigravity / Gemini + Claude | 6 | ~1.5 | unknown | unknown | Phase 6 Reflect & TZ hardening: filled `PORTFOLIO.md`, `ai-log/PROGRESS.md`, `LEARNING.md` (13 entries), closed `OPEN_QUESTIONS.md`; 10 live & `/dev-console/` screenshots in `README.md`; fixed 3D atrium escalator route (`MallMap3D.tsx`); added Telegram bot avatar + 640×360 welcome banner + emojis + Mini App WebApp button; added Mini App HMAC-SHA256 `initData` verification + SDK loader; added SEO (`sitemap.xml`, `robots.txt`, JSON-LD); added stdlib CSV/XLSX product import API & `/panel/stores` UI; added README secrets guide & slash-command rule (27/27 tests, 29/29 build OK) |
| 2026-12-27 | Antigravity / Gemini Neon (Medium) | 6 | ~0.8 (09:15–10:05) | unknown | unknown | v1.22.0 pre-submission polish: 26/26 unique store 2-tier WebP covers, 4-photo store gallery, desktop drag-to-swipe carousels, smart categories header, cinema & playground tickets, food portions + business-lunch fix, tenant variant CRUD API + UI + tests (`29/29` Django tests, `29/29` Next build), README/CHANGELOG/PROGRESS update |

**Jami:** ~4.8+ soat · unknown token · $unknown

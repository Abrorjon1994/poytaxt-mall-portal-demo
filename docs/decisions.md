# Decisions

Every decision someone could question later: a library, database, architecture,
hosting, data format, or an approach tried and rejected. Newest first.
Never edit an old entry: add a new one that supersedes it and say so.

<!--
## YYYY-MM-DD — <the decision, one line>
Why: <the reason, with the number or evidence that settled it>
Rejected: <alternatives and why not>
Revisit when: <the condition that would change it>
-->

## 2026-12-27 — Homepage showcase: horizontal carousels + per-category Top-2 analytics & daily fairness rotation
Why: Stacking categories, promotions, and 6 arbitrary stores vertically created excessive mobile scroll and raised tenant-fairness questions ("why are these 6 stores picked?"). Moving categories to a single-row compact icon+name pill strip and promotions/stores to native CSS scroll-snap horizontal carousels cuts vertical height while keeping zero new frontend dependencies. For the stores carousel (`GET /api/stores/popular/?per_category=2&days=14`), capping at Top-2 per category (12 cards across 6 categories, round-robin interleaved) scales cleanly to 50–200+ tenants: Slot 1 is the genuine 14-day rolling-window popularity leader (`store_view`, `contact_click`, `promo_view`), while Slot 2 uses deterministic daily rotation (`sha256(date:store_id)`) to prevent the cold-start / Matthew effect so every tenant gets fair homepage visibility.
Rejected: Showing only `.slice(0, 6)` stores (hides remaining tenants unfairly); showing all 60+ stores in one carousel (poor UX and heavy DOM at scale); all-time popularity without rotation (permanently buries new tenants).
Revisit when: The mall introduces paid sponsored/featured homepage slots — Slot 1 or a dedicated banner can then be monetized while keeping Slot 2 organic/fair.

## 2026-12-24 — Keep DRF TokenAuthentication in localStorage for portfolio demo
Why: The Next.js frontend (Vercel) and Django API (Railway) run on separate origins. Using `HttpOnly; SameSite=Lax` cookies across different domains fails without either `SameSite=None; Secure` + full CSRF handling or a Next.js rewrite proxy. For the portfolio demo, keeping DRF `TokenAuthentication` in `localStorage` (`frontend/src/lib/panelApi.ts`) keeps deployment simple and reliable while relying on React escaping, short token rotation on logout, and strict backend RBAC/throttling.
Rejected: Immediate migration to `HttpOnly` cookie auth (adds cross-origin CSRF complexity and requires rewriting auth flows and tests during Phase 5 ship prep).
Revisit when: Moving to commercial production, or serving frontend and backend under the same domain/proxy — then switch to `HttpOnly; Secure; SameSite=Lax` cookies (or short-lived JWT + HttpOnly refresh cookie).

## 2026-12-24 — Production HTTPS redirect exempts `/api/health/` and starts HSTS at 3600s
Why: Railway terminates TLS at its edge proxy and may probe `/api/health/` over plain internal HTTP. Enabling `SECURE_SSL_REDIRECT = True` without `SECURE_REDIRECT_EXEMPT = [r"^api/health/$"]` would return `301` instead of `200` and fail health checks. Starting `SECURE_HSTS_SECONDS` at `3600` (configurable via `DJANGO_HSTS_SECONDS`) with `INCLUDE_SUBDOMAINS=False` and `PRELOAD=False` prevents locking out misconfigured subdomains before the live custom domain is verified.
Rejected: Setting `SECURE_HSTS_SECONDS=31536000` with `PRELOAD=True` on day one (irreversible/hard to undo if DNS or HTTPS is misconfigured); leaving `SECURE_SSL_REDIRECT=False` (fails `security.W008` and relies solely on proxy redirects).
Revisit when: Live Railway + custom domain HTTPS has been verified stable for several days — then raise `DJANGO_HSTS_SECONDS` to `31536000` via Railway env var.

## 2026-12-19 — Hybrid Admin & Role-Based Cabinets (Next.js /panel + django-unfold)
Why: Raw Django Admin is unsuitable for non-technical mall managers, tenants, and marketing analysts. Building a branded Next.js `/panel` with strict backend RBAC (Superadmin, Content Manager, Tenant, Analyst) + visual analytics delivers a modern SaaS experience, while adding `django-unfold` upgrades `/admin/` for developer back-office tasks.
Rejected: Django Unfold alone (still feels like a DB CRUD admin for tenants and analysts); Next.js `/panel` without Unfold (leaves `/admin/` dated).
Revisit when: Adding 2FA or OAuth/SSO for enterprise deployment.

## 2026-12-19 — Defer Telegram HTML Widgets (Bot API 10.4) to Phase 2+
Why: HTML Widgets are limited to 32 KB uncompressed with zero direct network access inside a strict sandbox, and rollout/client compatibility is still evolving. Our existing Next.js + 3-floor SVG map + Dijkstra routing already delivers a richer experience once deployed over HTTPS.
Rejected: Rewriting core bot UX as inline HTML Widgets during MVP (adds risk and delays ship without helping core flows).
Revisit when: After Stage 5 live deploy, optionally add a lightweight widget card for quick store/promo previews.

## 2026-12-19 — UI direction: C Minimal layout + A Klassik palette, built directly in Next.js + Tailwind
Why: C Minimal has the cleanest hierarchy, visible UZ/RU switch, and navigation clarity, while A Klassik brings the warm tcmall.uz luxury palette (#F7F2F0 blush, #1A212F navy, #95594A dark copper for 4.5:1 contrast, Cormorant Garamond + Jost). Building directly in Tailwind components eliminates costly HTML mockup rework and covers both desktop and mobile (360px+) required by MVP.
Rejected: Editing legacy 100 KB `.dc.html` Mini App mockups (high token cost, missing desktop/store-card/promos screens); B Kechki dark-only theme (lower daytime readability and contrast issues).
Revisit when: Stakeholder supplies an official brand book or requests dark mode.

## 2026-12-19 — Final Phase 3 stack: Django 5 + DRF + Next.js (TS/Tailwind) + PostgreSQL + aiogram 3
Why: Matches developer's Python/Django strength while focusing learning on modern React/Next.js frontend and SVG maps; fits $5/month hosting budget (Vercel Hobby + Railway Hobby + Neon Free + Cloudflare R2). Use SQLite for zero-friction local dev and PostgreSQL (`pg_trgm`) in production via `DATABASE_URL`.
Rejected: All-TypeScript Next.js + Payload CMS (steep backend learning curve); Django templates + HTMX (does not teach React/Next.js frontend).
Revisit when: Moving to real commercial production in Uzbekistan (requires local hosting per ZRU-547 and paid Vercel/hosting plan).

## 2026-12-19 — Enable token-saver mode in AGENTS.md and fix Windows Codex hooks
Why: Per-message logging to 4–5 files plus reading 100 KB legacy HTML mockups multiplied Codex token usage 3–5x while slowing real progress. Also `python3` and POSIX `$(git rev-parse ...)` failed on Windows in `.codex/hooks.json`. Batching logs to session end (`saqla`) and ignoring `docs/design/mockups/*.dc.html` keeps portfolio evidence intact while unblocking fast Phase 3–4 execution.
Rejected: Keeping strict per-message journaling during active coding (too slow and expensive); deleting `AGENTS.md` entirely (loses portfolio/mentor structure).
Revisit when: Switching to a non-Windows machine where `python` is unavailable (use `python3`), or if strict per-turn prompt scoring is needed again.

## 2026-12-13 — Mini App mockups use tcmall.uz visual language, demo name "Poytaxt"
Why: Developer asked to use https://tcmall.uz/en as the design reference. Taken: navy #1A212F, copper #BC7D6B, blush #F7F2F0, serif display + geometric sans, pill buttons, circle icon buttons. Their logo and name are not copied; PRD v0.2 demo name "Poytaxt" is kept. Copper text darkened to #95594A for 4.5:1 contrast.
Rejected: Three unrelated looks (first draft: Marmar / Tungi butik / Galereya) — replaced after the reference arrived.
Revisit when: The stakeholder confirms the real mall brand, or supplies a brand book.

## 2026-12-13 — Developer constraints for the stack: Django backend, learn frontend, hosting up to $5/month
Why: Developer's answer in Phase 2: knows Python/Django, wants to learn frontend; free hosting preferred, paid allowed up to $5/month. RESEARCH.md section 5 recommends Django + DRF + Next.js + aiogram on Vercel Hobby + Railway Hobby ($5) + Neon Free + Cloudflare R2. Final stack decision is made in Phase 3.
Rejected: All-TypeScript stack (Next.js + Payload): the developer would learn backend and frontend from zero in 1–2 weeks; Render Free for Django: sleeps after 15 minutes, ~1 minute cold start hurts the bot.
Revisit when: Railway usage goes over the $5 credit, or the developer chooses another frontend.

## 2026-12-13 — Scope: customer TZ MVP plus in-map route as Should (confirms the PRD v0.2 entry below)
Why: Developer chose this on 2026-12-13. The TZ is the customer's written spec; the route was the developer's wish from brainstorm round 2 and nothing depends on it, so it is safe to build last or drop.
Rejected: TZ only (drops the developer's route idea); brainstorm scope with bot marketplace and payment (contradicts the TZ).
Revisit when: The deadline is at risk (drop the route first), or the customer confirms marketplace economics.


## 2026-12-13 — PRD v0.2 follows the customer's TZ v1.0 MVP (pending developer confirmation, OPEN_QUESTIONS #18)
Why: The customer's written TZ (23.11.2026) puts marketplace and payment in stage 3 ("not in MVP without confirmed economics", payment after legal check) and QR routing in stage 2. A written spec outranks our reading of voice messages.
Rejected: Keeping the brainstorm scope (bot marketplace + payment + route in v1) — contradicts the customer's spec and is larger than the 1–2 week deadline.
Revisit when: The developer chooses otherwise in #18, or the customer confirms marketplace economics.


## 2026-12-13 — First version: marketplace inside a Telegram bot (supersedes "Telegram bot for stores, no marketplace")
Why: Developer clarified in brainstorm round 2: buyers purchase products through the bot, stores sell through it, and online payment is for these purchases. Separate web/mobile marketplace apps come later.
Rejected: No marketplace in v1 (previous entry); a web marketplace in v1 (more UI work than a bot).
Revisit when: Bot usage shows buyers want a web catalog with checkout, or the customer rejects Telegram.

## 2026-12-13 — Payment phrase means both online payment and responsive design (supersedes the payment entry below)
Why: Developer added responsive design to their reading; both are now requirements.
Rejected: Only one of the two readings.
Revisit when: The customer confirms the meaning.

## 2026-12-13 — Build order: website core, map, admin, promotions, bot (stores, buyers), payment, route
Why: Steps 1–4 give a complete site to show; the bot needs stores created in admin first; payment needs a merchant contract (test mode for demo); in-mall routing is the hardest and nothing depends on it.
Rejected: Bot first (no stores to sell yet without admin); routing early (high risk for the 1–2 week deadline).
Revisit when: The customer says the bot marketplace matters more than the website.


## 2026-12-13 — Interpret "to'lov moslashgan" as online payment (developer override)
Why: Developer decided the customer means online payment (Uzcard, Humo, Apple Pay, Google Pay, Visa, Mastercard). The AI's reading of the transcript leaned to "to'liq moslashgan" (fully responsive), because the sentence is about phones, tablets and computers. Developer instruction wins; recorded as ASSUMPTION, open question #1 and #12.
Rejected: Responsive-only reading (kept as a requirement anyway, not as the meaning of this phrase).
Revisit when: The customer confirms, or the payment object (#12) cannot be defined without a marketplace.

## 2026-12-13 — First version: Telegram bot for stores, no marketplace
Why: Developer's scope choice in brainstorm round 1; the customer called the marketplace a "future" idea.
Rejected: Full marketplace (cart, orders, delivery) in v1, too big for a 1–2 week deadline.
Revisit when: Customer asks for online orders, or the payment question (#12) needs a cart.

## 2026-12-13 — Languages: Uzbek and Russian at launch
Why: Developer's choice; covers the main audience of a mall in Uzbekistan.
Rejected: Uzbek, Russian and English from day one (more content and translation work).
Revisit when: Customer confirms tourists or foreign tenants are a target.


## Now
Phase 5 (Ship prep) — Latest release is `v1.21.4` plus deploy/security hardening commits (`d6b25de`, `c5272a7`) and uncommitted SSL/HSTS + decision doc edits. All audit items are now resolved: `localStorage` DRF token documented for portfolio demo (`docs/decisions.md`), `SECURE_SSL_REDIRECT = True` with `/api/health/` exempt, and `SECURE_HSTS_SECONDS = 3600` (`DJANGO_HSTS_SECONDS`). 23/23 Django tests pass; `check --deploy` shows only expected `W005`/`W021`/`W009` (temp key).
Next: commit security/decision changes, push repo + tags to GitHub, update `docs/DEPLOY.md` with R2/`CSRF_TRUSTED_ORIGINS`/`DJANGO_HSTS_SECONDS`, then deploy to Neon, Railway, Cloudflare R2, and Vercel.

## Open
- [ ] Push repository and tags to GitHub (`git remote add origin <URL> && git push -u origin main --tags`)
- [ ] Deploy backend + bot on Railway, PostgreSQL on Neon, frontend on Vercel (`docs/DEPLOY.md`)
- [ ] Add live URL and screenshots to `README.md`
- [ ] Fill `PORTFOLIO.md` in your own words (Phase 6 Reflect)

## Phases
- [ ] 5. Ship: live URL, docs/DEPLOY.md with rollback steps
- [ ] 6. Reflect: PORTFOLIO.md, ai-log/PROGRESS.md

## Done
- [x] Fork the template (0.0.0)
- [x] Choose a project: projects/mall-portal (0.0.0)
- [x] Brainstorm rounds 1–2 and PRD v0.1 draft (0.0.0)
- [x] Customer TZ v1.0 analyzed, PRD v0.2 draft (0.0.0)
- [x] Scope decided: TZ MVP + route as Should (0.0.0)
- [x] Phase 1 brainstorm (0.0.0)
- [x] Stack constraints answered: Django, learn frontend, up to $5/month, AI card filling (0.0.0)
- [x] Phase 2 research: docs/RESEARCH.md reviewed and approved (0.0.0)
- [x] Phase 3 planning: ARCHITECTURE.md, STAGES.md, final stack & UI decisions (0.0.0)
- [x] Stage 1: Django + DRF backend core, transliteration search, seed data, admin, 9 tests (0.1.0)
- [x] Stage 2: Next.js + Tailwind public web app, UZ/RU, catalog, search, store detail, promos (0.2.0)
- [x] Stage 3: Interactive 3-floor SVG map, realistic architecture (lifts, escalator, WC), QR demo page, routing (0.3.4)
- [x] Stage 4: aiogram 3 Telegram bot, concierge UX, promo badges, tenant moderation queue, 15 tests (0.4.1)
- [x] Stage 5: Analytics API/events, frontend tracking, deploy & rollback docs, 17 tests (0.5.0)
- [x] Stage 6: Backend RBAC (4 roles), auth/panel APIs, analytics CSV, django-unfold, 20 tests (0.6.0)
- [x] Stage 7: Modern Next.js /panel UI for Superadmin, Manager, Tenant, and Analyst (0.7.0)
- [x] Stage 8: Products showcase & moderation, Superadmin user creation, UZ/RU panel, /dev-console/, 21 tests (0.8.0)
- [x] Stage 9: Standalone /panel shell, profile/password settings, 14-16px moderation UX, deactivation reason modal, Pillow WebP product images, 22 tests (0.9.0)
- [x] Stage 10: Tenant inbox unread badges, My Products + instant stock toggle, Product descriptions, Cancel buttons, 23 tests (0.10.0)
- [x] 3D boutiques & architectural mall (6 Blender GLB templates, panoramic lifts, twin escalators, exterior facade, FPV drone) (1.11.0)
- [x] Products catalog, events, feedback, Telegram Mini App, guest checkout, `#PX-XXXXX` tracking, Demo Click/Payme + auto-refund, in-chat bot ordering (1.17.0)
- [x] 2-tier WebP images, role-gated bot menu, GZip + immutable cache headers (1.18.0)
- [x] Hero live search dropdown, spotlight promo band, 1-click Telegram link/unlink, Jost typography, scroll-reveal motion system, flush 2D/3D escalators & wider atrium, panel `/images/*` fix, 15/40 unique product WebP sets (1.21.4)

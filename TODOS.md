## Now
Phase 4 (Build) — Stage 4 (0.4.0): Telegram bot (`aiogram 3`).
Stage 3 (0.3.0) Interactive SVG floor map with zoom/pan, clickable zones (`A-01`..`A-12`), and Dijkstra routing is complete and verified.
Next: build the `aiogram 3` Telegram bot (visitor search/promos/map links + tenant moderation submission).

## Open
- [ ] Add `aiogram 3` to `backend/requirements.txt` and configure `TELEGRAM_BOT_TOKEN` in `.env.example`
- [ ] Build visitor bot menu: UZ/RU language, store search (Latin/Cyrillic), categories, active promos, address/hours, map URL button
- [ ] Build tenant submission flow creating `ModerationRequest` (pending) for Admin review
- [ ] Add automated tests for bot helper/service logic

## Phases
- [ ] 4. Build: stage by stage, VERSION + CHANGELOG + git tag per stage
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
- [x] Stage 3: Interactive 1st-floor SVG map, zoom/pan, synced panel, Dijkstra shortest-path route (0.3.0)

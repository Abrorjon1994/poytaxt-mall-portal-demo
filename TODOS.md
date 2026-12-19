## Now
Phase 4 (Build) — Stage 3 (0.3.0): Interactive SVG floor map.
Stage 2 (0.2.0) Next.js + Tailwind public web app is complete with clean production build (`npm run build`) and UZ/RU responsive UI.
Next: build the interactive 1st-floor SVG map (`/map`) with clickable zones (`A-01`..`A-12`), zoom/pan controls inside the frame, and selected store panel.

## Open
- [ ] Build 1st-floor SVG map component (`A-01`..`A-12`, entrance, atrium, lift/escalator, WC icons)
- [ ] Connect `/map?floor=1&store=A-04` query params with zone highlighting and bottom/side store detail panel
- [ ] Add zoom/pan controls (`+` / `-` / reset) positioned cleanly inside the map frame
- [ ] Add optional shortest-path routing (Dijkstra) from entrance to selected store
- [ ] Verify mobile (360px) and desktop layouts and clean `npm run build`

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

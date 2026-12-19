## Now
Phase 4 (Build) — Stage 1 (0.1.0): Django + DRF backend core.
Phase 2 (Research) and Phase 3 (Planning: ARCHITECTURE.md, STAGES.md, final stack & UI decisions) are complete.
Next: initialize `backend/` Django + DRF project, models, transliteration search, seed data, API endpoints, and tests.

## Open
- [ ] Initialize `backend/` Django 5 + DRF project with `.env.example`, CORS, throttling, and `GET /api/health/`
- [ ] Create models: Floor, Category, Store, Promotion, ModerationRequest, AuditLog
- [ ] Implement Uzbek Cyrillic-to-Latin transliteration and store search endpoint
- [ ] Build public REST API (`/api/floors/`, `/api/categories/`, `/api/stores/`, `/api/promos/`)
- [ ] Add `seed_demo` management command (1 floor, 6 categories, 12 stores, 5 promos) and Django Admin
- [ ] Write and run automated tests for API, search, and expired promo filtering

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

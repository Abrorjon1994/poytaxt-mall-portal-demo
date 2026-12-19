# Changelog

Notable changes to this project. Newest first. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions: [SemVer](https://semver.org/).

## 2026-12-19 — Stage 1: Django + DRF backend core (0.1.0)

### Added
- Django 5 + DRF backend in `backend/` with CORS, DRF rate limiting, and `GET /api/health/`
- Core models: `Floor`, `Category`, `Store`, `Promotion`, `ModerationRequest`, and `AuditLog`
- Uzbek/Russian Cyrillic-to-Latin transliteration normalizer (`apps/directory/translit.py`) and unified `Store.search_text`
- Public REST API endpoints: `/api/floors/`, `/api/categories/`, `/api/stores/` (search + filters), `/api/stores/<slug>/`, `/api/promos/`
- Idempotent pilot seed command (`python manage.py seed_demo`): 1 floor, 6 categories, 12 stores, 5 active promos (+1 expired)
- Django Admin registration with moderation approve/reject actions that record `AuditLog` entries
- 9 automated unit and API tests covering transliteration, search, filters, expired promo hiding, health check, and moderation audit

<!--
Every release (end of a stage) gets one entry. The version in parentheses equals the VERSION file.
-->

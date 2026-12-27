from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import TestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.analytics.models import AnalyticsEvent
from apps.directory.models import Promotion, Store
from apps.directory.translit import normalize_search_text
from apps.moderation.models import AuditLog, ModerationRequest


class TransliterationTests(TestCase):
    def test_uzbek_cyrillic_and_apostrophes(self):
        self.assertEqual(normalize_search_text("Оёқ кийим"), "oyoq kiyim")
        self.assertEqual(normalize_search_text("Ўзбекистон"), "o'zbekiston")
        self.assertEqual(normalize_search_text("Oʻzbekiston"), "o'zbekiston")
        self.assertEqual(normalize_search_text("Ғиёс"), "g'iyos")
        self.assertEqual(normalize_search_text("Адидас"), "adidas")

    def test_russian_and_punctuation(self):
        self.assertEqual(normalize_search_text("Обувь, кроссовки!"), "obuv krossovki")
        self.assertEqual(normalize_search_text("  Кофе  "), "kofe")


class DirectoryApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo")

    def setUp(self):
        self.client = APIClient()

    def test_health_endpoint(self):
        res = self.client.get(reverse("api-health"))
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["status"], "ok")
        self.assertIn("version", res.data)

    def test_floors_and_categories(self):
        floors = self.client.get(reverse("floor-list"))
        self.assertEqual(floors.status_code, 200)
        self.assertEqual(len(floors.data), 3)
        self.assertEqual([f["store_count"] for f in floors.data], [12, 8, 6])

        cats = self.client.get(reverse("category-list"))
        self.assertEqual(cats.status_code, 200)
        self.assertEqual(len(cats.data), 6)

    def test_store_search_latin_cyrillic_and_russian(self):
        for query in ("oyoq kiyim", "оёқ кийим", "обувь"):
            res = self.client.get(reverse("store-list"), {"q": query})
            self.assertEqual(res.status_code, 200)
            slugs = {item["slug"] for item in res.data}
            self.assertIn("passo", slugs, msg=f"Failed to find Passo for query={query!r}")

        res_atir = self.client.get(reverse("store-list"), {"q": "атир"})
        self.assertEqual([item["slug"] for item in res_atir.data], ["nota"])

    def test_store_filters(self):
        res_cat = self.client.get(reverse("store-list"), {"category": "food", "floor": 1})
        self.assertEqual(res_cat.status_code, 200)
        self.assertEqual({s["slug"] for s in res_cat.data}, {"silk-road-coffee", "choyxona-loft"})

        res_promo = self.client.get(reverse("store-list"), {"has_promo": "true"})
        self.assertEqual(res_promo.status_code, 200)
        # 8 active promos across 3 floors; TechPoint's promo is expired
        slugs = {s["slug"] for s in res_promo.data}
        self.assertEqual(len(slugs), 8)
        self.assertNotIn("techpoint", slugs)

    def test_expired_promotions_are_hidden(self):
        res = self.client.get(reverse("promo-list"))
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data), 8)
        store_slugs = {p["store"]["slug"] for p in res.data}
        self.assertNotIn("techpoint", store_slugs)

        # Store detail also hides expired promos
        detail = self.client.get(reverse("store-detail", kwargs={"slug": "techpoint"}))
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(detail.data["active_promotions"], [])

    def test_store_detail_includes_active_promotions(self):
        detail = self.client.get(reverse("store-detail", kwargs={"slug": "atelier-nur"}))
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(detail.data["zone_id"], "A-01")
        self.assertEqual(len(detail.data["active_promotions"]), 1)

    def test_popular_stores_per_category_analytics_and_rolling_window(self):
        # Give 'passo' (shoes/fashion) strong recent analytics engagement
        passo = Store.objects.get(slug="passo")
        for _ in range(5):
            AnalyticsEvent.objects.create(
                event_type=AnalyticsEvent.EventType.STORE_VIEW,
                store=passo,
                source=AnalyticsEvent.Source.WEB,
            )

        # Give another store in the same category an OLD event outside the 14-day window
        peer = (
            Store.objects.filter(category=passo.category, is_active=True)
            .exclude(id=passo.id)
            .first()
        )
        self.assertIsNotNone(peer)
        old_ev = AnalyticsEvent.objects.create(
            event_type=AnalyticsEvent.EventType.STORE_VIEW,
            store=peer,
            source=AnalyticsEvent.Source.WEB,
        )
        AnalyticsEvent.objects.filter(pk=old_ev.pk).update(
            created_at=timezone.now() - timedelta(days=30)
        )

        res = self.client.get(reverse("store-popular"), {"per_category": 2, "days": 14})
        self.assertEqual(res.status_code, 200)
        # 6 seeded categories × 2 per category = 12 stores max
        self.assertEqual(len(res.data), 12)
        # First 6 items (slot 1 wave) must contain one winner per category, including passo
        first_wave_slugs = [s["slug"] for s in res.data[:6]]
        self.assertIn("passo", first_wave_slugs)
        # Each category appears at most 2 times
        cat_counts: dict[str, int] = {}
        for item in res.data:
            slug = item["category"]["slug"]
            cat_counts[slug] = cat_counts.get(slug, 0) + 1
        self.assertTrue(all(count <= 2 for count in cat_counts.values()))


class ModerationAuditTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo")

    def test_approving_moderation_request_creates_audit_log(self):
        User = get_user_model()
        admin_user = User.objects.create_superuser("admin", "admin@example.com", "pass123456")
        store = Store.objects.get(slug="atelier-nur")

        req = ModerationRequest.objects.create(
            store=store,
            submitted_by_tg_id="123456789",
            payload_json={"working_hours": "10:00–23:00"},
        )
        log = req.mark_reviewed(
            status=ModerationRequest.Status.APPROVED,
            reviewer=admin_user,
            note="Verified with tenant",
        )

        req.refresh_from_db()
        self.assertEqual(req.status, ModerationRequest.Status.APPROVED)
        self.assertEqual(req.reviewed_by, admin_user)
        self.assertIsNotNone(req.reviewed_at)
        self.assertEqual(AuditLog.objects.count(), 1)
        self.assertEqual(log.action, "moderation_approved")
        self.assertEqual(log.target_id, str(store.id))

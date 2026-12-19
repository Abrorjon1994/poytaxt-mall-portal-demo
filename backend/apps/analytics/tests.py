from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from .models import AnalyticsEvent


class AnalyticsApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo")

    def setUp(self):
        self.client = APIClient()

    def test_create_analytics_events_public(self):
        res1 = self.client.post(
            reverse("analytics-event-create"),
            {"event_type": "store_view", "store_slug": "passo", "source": "web"},
            format="json",
        )
        self.assertEqual(res1.status_code, 201)

        res2 = self.client.post(
            reverse("analytics-event-create"),
            {"event_type": "search", "query_text": "atir", "source": "bot"},
            format="json",
        )
        self.assertEqual(res2.status_code, 201)
        self.assertEqual(AnalyticsEvent.objects.count(), 2)

    def test_summary_requires_admin(self):
        anon = self.client.get(reverse("analytics-summary"))
        self.assertIn(anon.status_code, (401, 403))

        User = get_user_model()
        admin = User.objects.create_superuser("analyst", "a@example.com", "pass123456")
        self.client.force_authenticate(user=admin)
        AnalyticsEvent.objects.create(event_type="search", query_text="oyoq", source="web")

        res = self.client.get(reverse("analytics-summary"))
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["total_events"], 1)
        self.assertEqual(res.data["by_type"]["search"], 1)

from django.core.management import call_command
from django.test import TestCase, override_settings

from apps.bot.services import (
    build_map_url,
    format_promos_message,
    format_store_card,
    list_active_promos,
    search_stores,
    submit_tenant_moderation,
)
from apps.directory.models import Store
from apps.moderation.models import ModerationRequest


@override_settings(PUBLIC_WEB_URL="https://poytaxt.example")
class BotServicesTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo")

    def test_search_stores_latin_cyrillic_and_russian(self):
        for q in ("oyoq kiyim", "оёқ кийим", "обувь"):
            results = search_stores(q)
            slugs = {s.slug for s in results}
            self.assertIn("passo", slugs, msg=f"Missing Passo for query={q!r}")

    def test_format_store_card_and_map_url(self):
        store = Store.objects.select_related("category", "floor").get(slug="atelier-nur")
        self.assertEqual(
            build_map_url(store),
            "https://poytaxt.example/map?floor=1&store=A-01",
        )
        uz_text = format_store_card(store, "uz")
        ru_text = format_store_card(store, "ru")
        self.assertIn("Atelier Nur", uz_text)
        self.assertIn("1-qavat", uz_text)
        self.assertIn("1-й этаж", ru_text)

    def test_active_promos_exclude_expired(self):
        promos = list_active_promos()
        self.assertEqual(len(promos), 8)
        rendered = format_promos_message(promos, "uz")
        self.assertNotIn("tugagan", rendered.lower())

    def test_submit_tenant_moderation_creates_pending_request(self):
        req = submit_tenant_moderation("passo", 987654321, "Yangi -25% aksiya")
        self.assertEqual(req.status, ModerationRequest.Status.PENDING)
        self.assertEqual(req.submitted_by_tg_id, "987654321")
        self.assertEqual(req.store.slug, "passo")
        self.assertEqual(req.payload_json["source"], "telegram_bot")

        with self.assertRaises(Store.DoesNotExist):
            submit_tenant_moderation("nonexistent-store", 1, "Test")

    def test_inline_url_button_skips_localhost(self):
        from apps.bot.handlers import _is_telegram_button_url_allowed

        self.assertFalse(_is_telegram_button_url_allowed("http://localhost:3000/map?floor=1"))
        self.assertFalse(_is_telegram_button_url_allowed("http://127.0.0.1:3001/map?floor=1"))
        self.assertTrue(_is_telegram_button_url_allowed("https://poytaxt.vercel.app/map?floor=1"))

    def test_concierge_formatting_and_no_results(self):
        from apps.bot.services import (
            format_no_results_message,
            format_search_results_list,
            format_store_button_label,
        )

        # Single match with active promo shows promo line
        nota = search_stores("atir")[0]
        card = format_store_card(nota, "uz", query="atir")
        self.assertIn("1 ta do'kon topildi", card)
        self.assertIn("Aksiya:", card)

        # Multiple matches show floor in words and promo badge only when active
        shoes = search_stores("oyoq")
        listing = format_search_results_list("oyoq", shoes, "uz")
        self.assertIn("1-qavat", listing)
        self.assertIn("-30%", listing)
        self.assertTrue(any("qavat" in format_store_button_label(s, "uz") for s in shoes))

        # Store without active promo must NOT show "Aksiya:"
        maison = search_stores("maison")[0]
        self.assertNotIn("Aksiya:", format_store_card(maison, "uz"))

        # Friendly no-results message
        empty = format_no_results_message("shlyapa", "uz")
        self.assertIn("shlyapa", empty)
        self.assertIn("boshqa qiziqarli bo'limlar", empty)

    def test_main_keyboard_has_webapp_on_https_and_emojis(self):
        from apps.bot.handlers import _main_keyboard

        kb_uz = _main_keyboard("uz")
        self.assertEqual(kb_uz.keyboard[0][0].text, "🛍 Poytaxt Mini App")
        self.assertEqual(kb_uz.keyboard[0][0].web_app.url, "https://poytaxt.example/mini")
        self.assertEqual(kb_uz.keyboard[1][0].text, "🔍 Do'konlar")

        with override_settings(PUBLIC_WEB_URL="http://localhost:3000"):
            kb_local = _main_keyboard("ru")
            self.assertEqual(kb_local.keyboard[0][0].text, "🔍 Магазины")

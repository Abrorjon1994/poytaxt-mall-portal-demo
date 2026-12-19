from datetime import timedelta

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.accounts.models import UserProfile
from apps.analytics.models import AnalyticsEvent
from apps.directory.models import Store
from apps.moderation.models import ModerationRequest

User = get_user_model()


class Command(BaseCommand):
    help = "Seed local demo role accounts (superadmin, manager, tenant, analyst) and sample analytics/moderation data."

    def handle(self, *args, **options):
        if not settings.DEBUG:
            self.stderr.write(
                self.style.ERROR("seed_demo_panel can only be run when DJANGO_DEBUG=True.")
            )
            return

        passo = Store.objects.filter(slug="passo").first()
        atelier = Store.objects.filter(slug="atelier-nur").first()
        nota = Store.objects.filter(slug="nota").first()

        demo_accounts = [
            ("demo_admin", "Admin Demo", "admin@poytaxt.demo", "Demo1234!", UserProfile.Role.SUPERADMIN, None, True),
            ("demo_manager", "Kontent Menejer", "manager@poytaxt.demo", "Demo1234!", UserProfile.Role.CONTENT_MANAGER, None, False),
            ("demo_tenant", "Passo Ijarachi", "tenant@poytaxt.demo", "Demo1234!", UserProfile.Role.TENANT, passo, False),
            ("demo_analyst", "Marketing Analitik", "analyst@poytaxt.demo", "Demo1234!", UserProfile.Role.ANALYST, None, False),
        ]

        for username, full_name, email, pwd, role, store, is_super in demo_accounts:
            user, created = User.objects.get_or_create(
                username=username,
                defaults={
                    "email": email,
                    "first_name": full_name,
                    "is_staff": is_super,
                    "is_superuser": is_super,
                },
            )
            if created:
                user.set_password(pwd)
                user.save()
            UserProfile.objects.update_or_create(
                user=user,
                defaults={"role": role, "store": store},
            )

        # Seed sample analytics events only if table is empty
        if AnalyticsEvent.objects.count() == 0 and passo and atelier and nota:
            now = timezone.now()
            samples = [
                ("search", None, "atir", "bot", 0),
                ("search", None, "oyoq kiyim", "web", 0),
                ("search", None, "oyoq kiyim", "bot", 1),
                ("search", None, "kofe", "web", 1),
                ("search", None, "atir", "web", 2),
                ("search", None, "palto", "web", 3),
                ("store_view", passo, "", "web", 0),
                ("store_view", passo, "", "web", 1),
                ("store_view", atelier, "", "web", 0),
                ("store_view", atelier, "", "web", 2),
                ("store_view", nota, "", "web", 1),
                ("store_view", nota, "", "bot", 3),
                ("contact_click", passo, "", "web", 0),
                ("contact_click", atelier, "", "web", 2),
                ("promo_view", passo, "", "web", 1),
            ]
            for ev_type, st, q, src, days_ago in samples:
                obj = AnalyticsEvent.objects.create(
                    event_type=ev_type, store=st, query_text=q, source=src
                )
                AnalyticsEvent.objects.filter(pk=obj.pk).update(
                    created_at=now - timedelta(days=days_ago)
                )

        # Seed sample pending moderation request if empty
        if ModerationRequest.objects.count() == 0 and passo:
            ModerationRequest.objects.create(
                store=passo,
                submitted_by_tg_id="demo_tenant",
                payload_json={
                    "request_type": "promo_request",
                    "promo_title_uz": "Dam olish kunlari barcha tuflilarga -25%",
                    "promo_title_ru": "В выходные скидка -25% на все туфли",
                    "promo_discount": "-25%",
                    "message": "Shanba va yakshanba kunlari amal qiladi.",
                    "source": "tenant_web_cabinet",
                },
                status=ModerationRequest.Status.PENDING,
            )

        self.stdout.write(
            self.style.SUCCESS(
                "Seeded 4 demo panel accounts (demo_admin, demo_manager, demo_tenant, demo_analyst) + sample analytics & moderation data."
            )
        )

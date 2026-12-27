from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import TestCase, override_settings
from django.urls import reverse
from rest_framework.test import APIClient

from apps.accounts.models import UserProfile
from apps.directory.models import Store
from apps.moderation.models import AuditLog, ModerationRequest

User = get_user_model()


@override_settings(DEBUG=True)
class AccountsRbacApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo")
        call_command("seed_demo_panel")

    def setUp(self):
        self.client = APIClient()

    def _login_as(self, username: str) -> str:
        res = self.client.post(
            reverse("auth-login"),
            {"username": username, "password": "Demo1234!"},
            format="json",
        )
        self.assertEqual(res.status_code, 200)
        token = res.data["token"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
        return token

    def test_login_me_and_logout(self):
        self._login_as("demo_manager")
        me = self.client.get(reverse("auth-me"))
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.data["role"], UserProfile.Role.CONTENT_MANAGER)

        out = self.client.post(reverse("auth-logout"))
        self.assertEqual(out.status_code, 200)

        # Token must be invalidated after logout
        after = self.client.get(reverse("auth-me"))
        self.assertEqual(after.status_code, 401)

    def test_rbac_enforcement_across_four_roles(self):
        # 1. Tenant can access own store & submit moderation, but NOT manager stores or analytics
        self._login_as("demo_tenant")
        self.assertEqual(self.client.get(reverse("panel-tenant-store")).status_code, 200)
        self.assertEqual(self.client.get(reverse("panel-store-list")).status_code, 403)
        self.assertEqual(self.client.get(reverse("analytics-summary")).status_code, 403)
        self.assertEqual(self.client.get(reverse("panel-user-list")).status_code, 403)

        # 2. Analyst can read analytics summary & CSV export, but NOT edit stores or review moderation
        self._login_as("demo_analyst")
        summary = self.client.get(reverse("analytics-summary"), {"days": 30})
        self.assertEqual(summary.status_code, 200)
        self.assertGreater(summary.data["total_events"], 0)
        export = self.client.get(reverse("analytics-export"), {"days": 30})
        self.assertEqual(export.status_code, 200)
        self.assertIn("text/csv", export["Content-Type"])
        self.assertEqual(self.client.get(reverse("panel-store-list")).status_code, 403)

        # 3. Content Manager can list stores & review moderation, but NOT view users list
        self._login_as("demo_manager")
        self.assertEqual(self.client.get(reverse("panel-store-list")).status_code, 200)
        self.assertEqual(self.client.get(reverse("panel-moderation-list")).status_code, 200)
        self.assertEqual(self.client.get(reverse("panel-user-list")).status_code, 403)

        # 4. Superadmin can access users list and everything else
        self._login_as("demo_admin")
        users = self.client.get(reverse("panel-user-list"))
        self.assertEqual(users.status_code, 200)
        self.assertGreaterEqual(len(users.data), 4)

    def test_tenant_submission_and_manager_approval_applies_update(self):
        # Tenant submits new working hours for Passo
        self._login_as("demo_tenant")
        create = self.client.post(
            reverse("panel-tenant-requests"),
            {
                "request_type": "store_update",
                "working_hours": "09:30–22:30",
                "message": "Yangi ish vaqti",
            },
            format="json",
        )
        self.assertEqual(create.status_code, 201)
        req_id = create.data["id"]

        # Store must NOT change before approval!
        passo = Store.objects.get(slug="passo")
        self.assertNotEqual(passo.working_hours, "09:30–22:30")

        # Content manager approves the request
        self._login_as("demo_manager")
        review = self.client.post(
            reverse("panel-moderation-review", kwargs={"pk": req_id}),
            {"status": "approved", "note": "Tasdiqlandi"},
            format="json",
        )
        self.assertEqual(review.status_code, 200)

        passo.refresh_from_db()
        self.assertEqual(passo.working_hours, "09:30–22:30")
        self.assertTrue(
            AuditLog.objects.filter(action="moderation_approved", target_id=str(passo.id)).exists()
        )

    def test_superadmin_creates_user_and_tenant_submits_product(self):
        from apps.directory.models import Product

        # Superadmin creates a new content manager
        self._login_as("demo_admin")
        created = self.client.post(
            reverse("panel-user-list"),
            {
                "username": "new_mgr",
                "full_name": "New Manager",
                "password": "StrongPass123",
                "role": UserProfile.Role.CONTENT_MANAGER,
            },
            format="json",
        )
        self.assertEqual(created.status_code, 201)
        self.assertEqual(created.data["role"], UserProfile.Role.CONTENT_MANAGER)

        # Tenant submits a new product for Passo
        self._login_as("demo_tenant")
        prod_req = self.client.post(
            reverse("panel-tenant-requests"),
            {
                "request_type": "product_request",
                "product_name_uz": "Yangi sport tufli",
                "product_name_ru": "Новые спортивные туфли",
                "product_price_uzs": 650000,
                "product_in_stock": True,
            },
            format="json",
        )
        self.assertEqual(prod_req.status_code, 201)
        self.assertFalse(Product.objects.filter(name_uz="Yangi sport tufli").exists())

        # Manager approves -> Product goes live automatically
        self._login_as("demo_manager")
        review = self.client.post(
            reverse("panel-moderation-review", kwargs={"pk": prod_req.data["id"]}),
            {"status": "approved", "note": "OK"},
            format="json",
        )
        self.assertEqual(review.status_code, 200)
        self.assertTrue(Product.objects.filter(name_uz="Yangi sport tufli", price_uzs=650000).exists())

    def test_store_deactivation_requires_reason_and_profile_password(self):
        import io
        from django.core.files.uploadedfile import SimpleUploadedFile
        from PIL import Image

        # Deactivating a store without reason must fail (400)
        self._login_as("demo_manager")
        passo = Store.objects.get(slug="passo")
        bad = self.client.patch(
            reverse("panel-store-detail", kwargs={"pk": passo.id}),
            {"is_active": False},
            format="json",
        )
        self.assertEqual(bad.status_code, 400)

        # With reason succeeds and records AuditLog
        ok = self.client.patch(
            reverse("panel-store-detail", kwargs={"pk": passo.id}),
            {"is_active": False, "deactivation_reason": "Ta'mir / rekonstruksiya"},
            format="json",
        )
        self.assertEqual(ok.status_code, 200)
        passo.refresh_from_db()
        self.assertEqual(passo.deactivation_reason, "Ta'mir / rekonstruksiya")

        # Profile update & password change
        prof = self.client.patch(
            reverse("auth-profile"),
            {"full_name": "Menejer Yangi", "email": "mgr@poytaxt.uz"},
            format="json",
        )
        self.assertEqual(prof.status_code, 200)
        self.assertEqual(prof.data["full_name"], "Menejer Yangi")

        bad_pw = self.client.post(
            reverse("auth-change-password"),
            {"current_password": "wrong", "new_password": "NewPass123"},
            format="json",
        )
        self.assertEqual(bad_pw.status_code, 400)

        good_pw = self.client.post(
            reverse("auth-change-password"),
            {"current_password": "Demo1234!", "new_password": "NewPass123"},
            format="json",
        )
        self.assertEqual(good_pw.status_code, 200)

        # WebP image upload conversion
        buf = io.BytesIO()
        Image.new("RGB", (1600, 900), color=(149, 89, 74)).save(buf, format="PNG")
        buf.seek(0)
        upload = SimpleUploadedFile("sample.png", buf.read(), content_type="image/png")
        up_res = self.client.post(
            reverse("panel-upload-product-image"),
            {"image": upload},
            format="multipart",
        )
        self.assertEqual(up_res.status_code, 201)
        self.assertTrue(up_res.data["url"].endswith(".webp"))

    def test_tenant_inbox_unread_decrement_and_stock_toggle(self):
        from apps.directory.models import Product

        # Tenant submits a request
        self._login_as("demo_tenant")
        req_res = self.client.post(
            reverse("panel-tenant-requests"),
            {
                "request_type": "product_request",
                "product_name_uz": "Klassik kamar",
                "product_description_uz": "100% tabiiy charm",
                "product_price_uzs": 240000,
            },
            format="json",
        )
        req_id = req_res.data["id"]

        # Manager approves -> seen_by_tenant becomes False (unread=1)
        self._login_as("demo_manager")
        self.client.post(
            reverse("panel-moderation-review", kwargs={"pk": req_id}),
            {"status": "approved", "note": "OK"},
            format="json",
        )

        # Tenant checks overview -> unread_requests == 1
        self._login_as("demo_tenant")
        ov1 = self.client.get(reverse("panel-overview"))
        self.assertEqual(ov1.data["unread_requests"], 1)

        # Tenant opens request -> marks seen -> unread_requests == 0
        seen = self.client.post(reverse("panel-tenant-request-seen", kwargs={"pk": req_id}))
        self.assertEqual(seen.status_code, 200)
        self.assertEqual(seen.data["unread_requests"], 0)

        # Tenant toggles in_stock on own product
        prod = Product.objects.get(name_uz="Klassik kamar")
        self.assertEqual(prod.description_uz, "100% tabiiy charm")
        toggled = self.client.patch(
            reverse("panel-tenant-product-stock", kwargs={"pk": prod.id}),
            {"in_stock": False},
            format="json",
        )
        self.assertEqual(toggled.status_code, 200)
        self.assertFalse(toggled.data["in_stock"])

    def test_only_owner_superuser_can_create_or_deactivate_admins(self):
        # Owner superuser creates a regular panel Admin (must NOT get is_superuser/is_staff)
        self._login_as("demo_admin")
        created = self.client.post(
            reverse("panel-user-list"),
            {
                "username": "reviewer_admin",
                "full_name": "Reviewer Admin",
                "password": "StrongPass123",
                "role": UserProfile.Role.SUPERADMIN,
            },
            format="json",
        )
        self.assertEqual(created.status_code, 201)
        rev_user = User.objects.get(username="reviewer_admin")
        self.assertFalse(rev_user.is_superuser)
        self.assertFalse(rev_user.is_staff)

        # Log in as regular panel Admin
        res = self.client.post(
            reverse("auth-login"),
            {"username": "reviewer_admin", "password": "StrongPass123"},
            format="json",
        )
        self.assertEqual(res.status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {res.data['token']}")

        # Regular Admin does NOT see owner superuser in the users list
        listed = self.client.get(reverse("panel-user-list"))
        self.assertEqual(listed.status_code, 200)
        self.assertNotIn("demo_admin", [u["username"] for u in listed.data])

        # Regular Admin CANNOT create another Admin
        forbidden_create = self.client.post(
            reverse("panel-user-list"),
            {
                "username": "rogue_admin",
                "full_name": "Rogue",
                "password": "StrongPass123",
                "role": UserProfile.Role.SUPERADMIN,
            },
            format="json",
        )
        self.assertEqual(forbidden_create.status_code, 403)

        # Regular Admin CANNOT deactivate the owner superuser
        owner = User.objects.get(username="demo_admin")
        forbidden_patch = self.client.patch(
            reverse("panel-user-detail", kwargs={"pk": owner.id}),
            {"is_active": False},
            format="json",
        )
        self.assertEqual(forbidden_patch.status_code, 403)

        # Regular Admin CAN still create non-Admin roles (e.g. Analyst)
        allowed_create = self.client.post(
            reverse("panel-user-list"),
            {
                "username": "sub_analyst",
                "full_name": "Sub Analyst",
                "password": "StrongPass123",
                "role": UserProfile.Role.ANALYST,
            },
            format="json",
        )
        self.assertEqual(allowed_create.status_code, 201)

    def test_telegram_webapp_init_data_hmac_verification(self):
        import hashlib
        import hmac
        import json
        import time
        from urllib.parse import urlencode
        from django.test import override_settings

        bot_token = "123456:TEST_BOT_TOKEN_SECRET"
        tenant_user = User.objects.get(username="demo_tenant")
        tenant_user.profile.telegram_id = 987654321
        tenant_user.profile.save(update_fields=["telegram_id"])

        def make_init_data(auth_date: int, tamper_hash: bool = False) -> str:
            payload = {
                "auth_date": str(auth_date),
                "query_id": "AAHdF6IQAAAAAN0XohDhrOrc",
                "user": json.dumps(
                    {"id": 987654321, "first_name": "Abror", "username": "abror_dev"},
                    separators=(",", ":"),
                ),
            }
            check_str = "\n".join(f"{k}={v}" for k, v in sorted(payload.items()))
            secret = hmac.new(b"WebAppData", bot_token.encode(), hashlib.sha256).digest()
            sig = hmac.new(secret, check_str.encode(), hashlib.sha256).hexdigest()
            if tamper_hash:
                sig = "0" * 64
            payload["hash"] = sig
            return urlencode(payload)

        url = reverse("auth-telegram-webapp-verify")
        self.client.credentials()  # unauthenticated public endpoint

        with override_settings(TELEGRAM_BOT_TOKEN=bot_token):
            # Missing init_data -> 400
            missing = self.client.post(url, {}, format="json")
            self.assertEqual(missing.status_code, 400)

            # Tampered HMAC -> 401
            tampered = self.client.post(
                url,
                {"init_data": make_init_data(int(time.time()), tamper_hash=True)},
                format="json",
            )
            self.assertEqual(tampered.status_code, 401)
            self.assertFalse(tampered.data["verified"])

            # Expired auth_date (> 24h) -> 401
            expired = self.client.post(
                url,
                {"init_data": make_init_data(int(time.time()) - 90000)},
                format="json",
            )
            self.assertEqual(expired.status_code, 401)

            # Valid HMAC -> 200 with linked tenant role
            valid = self.client.post(
                url,
                {"init_data": make_init_data(int(time.time()))},
                format="json",
            )
            self.assertEqual(valid.status_code, 200)
            self.assertTrue(valid.data["verified"])
            self.assertEqual(valid.data["telegram_user"]["id"], 987654321)
            self.assertEqual(valid.data["linked_account"]["role"], UserProfile.Role.TENANT)

    def test_csv_and_xlsx_product_import(self):
        import io
        import zipfile
        from django.core.files.uploadedfile import SimpleUploadedFile
        from apps.directory.models import Product

        url = reverse("panel-import-products")

        # Tenant is forbidden (403)
        self._login_as("demo_tenant")
        csv_bytes = (
            "store_slug,name_uz,name_ru,price_uzs,in_stock\n"
            "atelier-nur,Import Ko'ylak,Импортное платье,420000,true\n"
        ).encode("utf-8")
        forbidden = self.client.post(
            url,
            {"file": SimpleUploadedFile("items.csv", csv_bytes, content_type="text/csv")},
            format="multipart",
        )
        self.assertEqual(forbidden.status_code, 403)

        # Content manager can import CSV (1 valid + 1 invalid row)
        self._login_as("demo_manager")
        csv_mixed = (
            "store_slug,name_uz,name_ru,price_uzs,in_stock\n"
            "atelier-nur,Import Ko'ylak,Импортное платье,420000,true\n"
            "no-such-store,Xato Tovar,Ошибка,100000,true\n"
        ).encode("utf-8")
        res_csv = self.client.post(
            url,
            {"file": SimpleUploadedFile("items.csv", csv_mixed, content_type="text/csv")},
            format="multipart",
        )
        self.assertEqual(res_csv.status_code, 200)
        self.assertEqual(res_csv.data["created"], 1)
        self.assertEqual(len(res_csv.data["errors"]), 1)
        self.assertTrue(
            Product.objects.filter(
                store__slug="atelier-nur", name_uz="Import Ko'ylak", price_uzs=420000
            ).exists()
        )

        # Minimal valid XLSX workbook generated with stdlib zipfile
        xlsx_buf = io.BytesIO()
        with zipfile.ZipFile(xlsx_buf, "w") as zf:
            zf.writestr(
                "xl/worksheets/sheet1.xml",
                '<?xml version="1.0" encoding="UTF-8"?>'
                '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
                "<sheetData>"
                '<row r="1">'
                '<c r="A1" t="inlineStr"><is><t>store_slug</t></is></c>'
                '<c r="B1" t="inlineStr"><is><t>name_uz</t></is></c>'
                '<c r="C1" t="inlineStr"><is><t>price_uzs</t></is></c>'
                "</row>"
                '<row r="2">'
                '<c r="A2" t="inlineStr"><is><t>passo</t></is></c>'
                '<c r="B2" t="inlineStr"><is><t>XLSX Tufli</t></is></c>'
                '<c r="C2"><v>590000</v></c>'
                "</row>"
                "</sheetData></worksheet>",
            )
        xlsx_buf.seek(0)
        res_xlsx = self.client.post(
            url,
            {
                "file": SimpleUploadedFile(
                    "catalog.xlsx",
                    xlsx_buf.read(),
                    content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                )
            },
            format="multipart",
        )
        self.assertEqual(res_xlsx.status_code, 200)
        self.assertEqual(res_xlsx.data["created"], 1)
        self.assertEqual(res_xlsx.data["errors"], [])
        self.assertTrue(
            Product.objects.filter(
                store__slug="passo", name_uz="XLSX Tufli", price_uzs=590000
            ).exists()
        )

    def test_tenant_can_crud_own_product_variants_and_not_others(self):
        from apps.directory.models import Product

        self._login_as("demo_tenant")
        own_store = User.objects.get(username="demo_tenant").profile.store
        own_prod = Product.objects.filter(store=own_store).first()
        other_prod = Product.objects.exclude(store=own_store).first()
        self.assertIsNotNone(own_prod)
        self.assertIsNotNone(other_prod)

        # Create a new variant (e.g. portion/ticket/size) on own product
        create_url = reverse(
            "panel-tenant-product-variant-create", kwargs={"pk": own_prod.id}
        )
        res_create = self.client.post(
            create_url,
            {
                "label_uz": "0.7 porsiya",
                "label_ru": "0.7 порции",
                "price_uzs": 45000,
                "stock_qty": 15,
            },
            format="json",
        )
        self.assertEqual(res_create.status_code, 201)
        created_var = next(
            (v for v in res_create.data["variants"] if v["label_uz"] == "0.7 porsiya"),
            None,
        )
        self.assertIsNotNone(created_var)
        self.assertEqual(created_var["price_uzs"], 45000)

        # Update variant price & stock
        detail_url = reverse(
            "panel-tenant-product-variant-detail",
            kwargs={"pk": own_prod.id, "variant_id": created_var["id"]},
        )
        res_patch = self.client.patch(
            detail_url, {"price_uzs": 49000, "stock_qty": 20}, format="json"
        )
        self.assertEqual(res_patch.status_code, 200)
        updated_var = next(
            v for v in res_patch.data["variants"] if v["id"] == created_var["id"]
        )
        self.assertEqual(updated_var["price_uzs"], 49000)
        self.assertEqual(updated_var["stock_qty"], 20)

        # Cross-tenant isolation: cannot add variant to another store's product
        other_url = reverse(
            "panel-tenant-product-variant-create", kwargs={"pk": other_prod.id}
        )
        res_other = self.client.post(
            other_url, {"label_uz": "Hack", "price_uzs": 1000}, format="json"
        )
        self.assertEqual(res_other.status_code, 404)

        # Delete own variant
        res_del = self.client.delete(detail_url)
        self.assertEqual(res_del.status_code, 200)
        self.assertFalse(
            any(v["id"] == created_var["id"] for v in res_del.data["variants"])
        )

    def test_demo_sandbox_mode_protects_shared_accounts_and_caps_creates(self):
        from django.test import override_settings

        with override_settings(DEMO_SANDBOX_MODE=True):
            # Shared demo user cannot change password
            self._login_as("demo_tenant")
            pw_res = self.client.post(
                reverse("auth-change-password"),
                {"current_password": "Demo1234!", "new_password": "LockedOut123"},
                format="json",
            )
            self.assertEqual(pw_res.status_code, 403)

            # Demo tenant can submit 2 requests, 3rd hits 429 cap
            req_url = reverse("panel-tenant-requests")
            for i in range(2):
                r = self.client.post(
                    req_url,
                    {
                        "request_type": "product_request",
                        "product_name_uz": f"Demo mahsulot {i}",
                        "product_price_uzs": 100000,
                    },
                    format="json",
                )
                self.assertEqual(r.status_code, 201)
            r3 = self.client.post(
                req_url,
                {
                    "request_type": "product_request",
                    "product_name_uz": "Demo mahsulot 3",
                    "product_price_uzs": 100000,
                },
                format="json",
            )
            self.assertEqual(r3.status_code, 429)

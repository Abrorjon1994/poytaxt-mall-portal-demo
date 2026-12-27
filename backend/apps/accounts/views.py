import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.authtoken.models import Token
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.analytics.models import AnalyticsEvent
from apps.directory.images import optimize_and_save_product_image
from apps.directory.models import Product, ProductImage, ProductVariant, Promotion, Store
from apps.directory.serializers import ProductBriefSerializer
from apps.moderation.models import AuditLog, ModerationRequest

from .importers import SpreadsheetImportError, parse_spreadsheet_rows
from .models import TelegramLinkToken, UserProfile, get_user_role
from .permissions import IsContentManagerOrAdmin, IsSuperAdmin, IsTenant
from .telegram_webapp import TelegramWebAppAuthError, verify_telegram_webapp_init_data
from .serializers import (
    AuditLogSerializer,
    CurrentUserSerializer,
    ModerationRequestSerializer,
    ModerationReviewSerializer,
    PanelPromoSerializer,
    PanelStoreReadSerializer,
    PanelStoreWriteSerializer,
    PanelUserCreateSerializer,
    PanelUserSerializer,
    StoreCompactSerializer,
    TenantSubmissionSerializer,
)

User = get_user_model()

DEMO_SANDBOX_USERNAMES = {
    "reviewer_admin",
    "demo_manager",
    "demo_tenant",
    "demo_analyst",
}


def _is_demo_sandbox_user(user) -> bool:
    return bool(
        getattr(settings, "DEMO_SANDBOX_MODE", False)
        and getattr(user, "is_authenticated", False)
        and not getattr(user, "is_superuser", False)
        and getattr(user, "username", "") in DEMO_SANDBOX_USERNAMES
    )


def _demo_quota_exceeded(user, action: str, limit: int) -> bool:
    if not _is_demo_sandbox_user(user):
        return False
    since = timezone.now() - timedelta(hours=24)
    return (
        AuditLog.objects.filter(
            actor=user, action=action, created_at__gte=since
        ).count()
        >= limit
    )


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    def post(self, request):
        username = (request.data.get("username") or "").strip()
        password = request.data.get("password") or ""
        if not username or not password:
            return Response(
                {"detail": "Username and password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user = authenticate(request=request, username=username, password=password)
        if not user or not user.is_active:
            return Response(
                {"detail": "Invalid username or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        token, _ = Token.objects.get_or_create(user=user)
        return Response(
            {
                "token": token.key,
                "user": CurrentUserSerializer(user).data,
            }
        )


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(CurrentUserSerializer(request.user).data)


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        return Response({"status": "logged_out"})


class ProfileUpdateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request):
        user = request.user
        full_name = request.data.get("full_name")
        email = request.data.get("email")
        if isinstance(full_name, str):
            user.first_name = full_name.strip()[:150]
            user.last_name = ""
        if isinstance(email, str):
            user.email = email.strip()[:254]
        user.save(update_fields=["first_name", "last_name", "email"])

        if "telegram_id" in request.data:
            raw_tg = request.data.get("telegram_id")
            profile, _ = UserProfile.objects.get_or_create(user=user)
            if raw_tg in (None, "", "null"):
                profile.telegram_id = None
            else:
                try:
                    tg_id = int(str(raw_tg).strip())
                    if tg_id <= 0:
                        raise ValueError("must be positive")
                except ValueError:
                    return Response(
                        {"detail": "Telegram ID must be a positive integer."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if UserProfile.objects.exclude(user=user).filter(telegram_id=tg_id).exists():
                    return Response(
                        {"detail": "This Telegram ID is already linked to another account."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                profile.telegram_id = tg_id
            profile.save(update_fields=["telegram_id"])

        return Response(CurrentUserSerializer(user).data)


class TelegramLinkTokenView(APIView):
    """Generate a 10-minute one-time deep-link token to connect Telegram in 1 click."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        now = timezone.now()
        TelegramLinkToken.objects.filter(user=request.user, used_at__isnull=True).delete()
        raw = secrets.token_urlsafe(12).replace("-", "").replace("_", "")[:18]
        expires_at = now + timedelta(minutes=10)
        obj = TelegramLinkToken.objects.create(
            user=request.user,
            token=raw,
            expires_at=expires_at,
        )
        bot_username = getattr(settings, "TELEGRAM_BOT_USERNAME", "")
        deep_link = (
            f"https://t.me/{bot_username}?start=link_{obj.token}" if bot_username else ""
        )
        return Response(
            {
                "token": obj.token,
                "deep_link": deep_link,
                "command": f"/start link_{obj.token}",
                "expires_at": expires_at.isoformat(),
                "bot_username": bot_username,
            },
            status=status.HTTP_201_CREATED,
        )


class TelegramUnlinkView(APIView):
    """Disconnect the linked Telegram account from the authenticated user."""

    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request):
        profile, _ = UserProfile.objects.get_or_create(user=request.user)
        profile.telegram_id = None
        profile.save(update_fields=["telegram_id"])
        TelegramLinkToken.objects.filter(user=request.user, used_at__isnull=True).delete()
        return Response(CurrentUserSerializer(request.user).data)


class TelegramWebAppVerifyView(APIView):
    """Verify Telegram Mini App initData signature (HMAC-SHA256) on the server."""

    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "webapp_verify"

    def post(self, request):
        init_data = (
            request.data.get("init_data")
            or request.headers.get("X-Telegram-Init-Data")
            or ""
        )
        if not init_data:
            return Response(
                {"detail": "init_data is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        bot_token = getattr(settings, "TELEGRAM_BOT_TOKEN", "")
        if not bot_token:
            return Response(
                {"detail": "Telegram bot token is not configured on the server."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        try:
            verified = verify_telegram_webapp_init_data(init_data, bot_token)
        except TelegramWebAppAuthError as exc:
            return Response(
                {"verified": False, "detail": str(exc)},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        tg_user = verified.get("user") or {}
        tg_id = tg_user.get("id")
        linked_profile = (
            UserProfile.objects.select_related("user", "store")
            .filter(telegram_id=tg_id, user__is_active=True)
            .first()
            if tg_id
            else None
        )

        return Response(
            {
                "verified": True,
                "auth_date": verified["auth_date"],
                "telegram_user": {
                    "id": tg_id,
                    "first_name": tg_user.get("first_name", ""),
                    "username": tg_user.get("username", ""),
                },
                "linked_account": (
                    {
                        "role": linked_profile.role,
                        "store_slug": linked_profile.store.slug if linked_profile.store else None,
                    }
                    if linked_profile
                    else None
                ),
            }
        )


class ChangePasswordView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        if _is_demo_sandbox_user(request.user):
            return Response(
                {
                    "detail": "Demo akkaunt parolini o'zgartirish xavfsizlik sababli o'chirilgan."
                },
                status=status.HTTP_403_FORBIDDEN,
            )
        current_password = request.data.get("current_password") or ""
        new_password = request.data.get("new_password") or ""
        if not request.user.check_password(current_password):
            return Response(
                {"detail": "Current password is incorrect."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if len(new_password) < 6:
            return Response(
                {"detail": "New password must be at least 6 characters."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        request.user.set_password(new_password)
        request.user.save(update_fields=["password"])
        AuditLog.objects.create(
            actor=request.user,
            action="password_changed",
            target_model="User",
            target_id=str(request.user.id),
            changes_json={"username": request.user.username},
        )
        return Response({"status": "password_updated"})


class ProductImageUploadView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser]

    def post(self, request):
        role = get_user_role(request.user)
        if role not in (
            UserProfile.Role.SUPERADMIN,
            UserProfile.Role.CONTENT_MANAGER,
            UserProfile.Role.TENANT,
        ):
            return Response(status=status.HTTP_403_FORBIDDEN)
        uploaded = request.FILES.get("image")
        if not uploaded:
            return Response(
                {"detail": "No image file provided (field: 'image')."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            url = optimize_and_save_product_image(uploaded)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"url": url}, status=status.HTTP_201_CREATED)


class PanelOverviewView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        role = get_user_role(request.user)
        if role == UserProfile.Role.TENANT:
            profile = getattr(request.user, "profile", None)
            if not profile or not profile.store_id:
                return Response(
                    {"role": role, "store": None, "pending_requests": 0, "active_promos": 0}
                )
            store = profile.store
            from apps.directory.models import Order

            return Response(
                {
                    "role": role,
                    "store": StoreCompactSerializer(store).data,
                    "pending_requests": ModerationRequest.objects.filter(
                        store=store, status=ModerationRequest.Status.PENDING
                    ).count(),
                    "unread_requests": ModerationRequest.objects.filter(
                        store=store, seen_by_tenant=False
                    )
                    .exclude(status=ModerationRequest.Status.PENDING)
                    .count(),
                    "new_orders": Order.objects.filter(
                        store=store, status=Order.Status.NEW
                    ).count(),
                    "active_promos": store.promotions.active_now().count(),
                    "store_views_7d": AnalyticsEvent.objects.filter(
                        store=store,
                        event_type=AnalyticsEvent.EventType.STORE_VIEW,
                        created_at__gte=timezone.now() - timedelta(days=7),
                    ).count(),
                }
            )

        from apps.directory.models import Order

        return Response(
            {
                "role": role,
                "total_stores": Store.objects.filter(is_active=True).count(),
                "active_promos": Promotion.objects.active_now().count(),
                "pending_moderation": ModerationRequest.objects.filter(
                    status=ModerationRequest.Status.PENDING
                ).count(),
                "new_orders": Order.objects.filter(status=Order.Status.NEW).count(),
                "total_events_7d": AnalyticsEvent.objects.filter(
                    created_at__gte=timezone.now() - timedelta(days=7)
                ).count(),
                "total_users": User.objects.filter(is_active=True).count()
                if role == UserProfile.Role.SUPERADMIN
                else None,
            }
        )


class PanelStoreListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsContentManagerOrAdmin]

    def get_queryset(self):
        return Store.objects.select_related("category", "floor").order_by(
            "floor__number", "zone_id"
        )

    def get_serializer_class(self):
        if self.request.method == "POST":
            return PanelStoreWriteSerializer
        return PanelStoreReadSerializer

    def create(self, request, *args, **kwargs):
        if _demo_quota_exceeded(request.user, "store_created", 2):
            return Response(
                {
                    "detail": "Demo rejimda har 24 soatda ko'pi bilan 2 ta do'kon qo'shish mumkin."
                },
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        store = serializer.save()
        AuditLog.objects.create(
            actor=self.request.user,
            action="store_created",
            target_model="Store",
            target_id=str(store.id),
            changes_json={"name": store.name, "zone_id": store.zone_id},
        )


class PanelStoreDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsContentManagerOrAdmin]
    queryset = Store.objects.select_related("category", "floor")

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return PanelStoreWriteSerializer
        return PanelStoreReadSerializer

    def perform_update(self, serializer):
        incoming_active = serializer.validated_data.get("is_active")
        reason = (serializer.validated_data.get("deactivation_reason") or "").strip()
        if incoming_active is False and not reason:
            raise ValidationError(
                {"deactivation_reason": "Deactivation reason is required when disabling a store."}
            )
        if incoming_active is True:
            store = serializer.save(deactivation_reason="")
        else:
            store = serializer.save()
        AuditLog.objects.create(
            actor=self.request.user,
            action="store_deactivated" if not store.is_active else "store_updated",
            target_model="Store",
            target_id=str(store.id),
            changes_json={
                "name": store.name,
                "is_active": store.is_active,
                "reason": store.deactivation_reason,
            },
        )


class PanelPromoListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsContentManagerOrAdmin]
    serializer_class = PanelPromoSerializer
    queryset = Promotion.objects.select_related("store").order_by("-created_at")

    def create(self, request, *args, **kwargs):
        if _demo_quota_exceeded(request.user, "promo_created", 2):
            return Response(
                {
                    "detail": "Demo rejimda har 24 soatda ko'pi bilan 2 ta aksiya qo'shish mumkin."
                },
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        promo = serializer.save()
        AuditLog.objects.create(
            actor=self.request.user,
            action="promo_created",
            target_model="Promotion",
            target_id=str(promo.id),
            changes_json={"title_uz": promo.title_uz, "store": promo.store.name},
        )


class PanelPromoDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsContentManagerOrAdmin]
    serializer_class = PanelPromoSerializer
    queryset = Promotion.objects.select_related("store")

    def perform_update(self, serializer):
        promo = serializer.save()
        AuditLog.objects.create(
            actor=self.request.user,
            action="promo_updated",
            target_model="Promotion",
            target_id=str(promo.id),
            changes_json={"title_uz": promo.title_uz, "is_active": promo.is_active},
        )


class PanelModerationListView(generics.ListAPIView):
    permission_classes = [IsContentManagerOrAdmin]
    serializer_class = ModerationRequestSerializer

    def get_queryset(self):
        qs = ModerationRequest.objects.select_related(
            "store", "store__floor", "reviewed_by"
        )
        status_filter = self.request.query_params.get("status", "").strip()
        if status_filter:
            qs = qs.filter(status=status_filter)
        return qs


class PanelModerationReviewView(APIView):
    permission_classes = [IsContentManagerOrAdmin]

    def post(self, request, pk: int):
        req_obj = get_object_or_404(
            ModerationRequest.objects.select_related("store"), pk=pk
        )
        serializer = ModerationReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        new_status = serializer.validated_data["status"]
        note = serializer.validated_data.get("note", "")

        # When approved, apply safe store_update or promo_request fields automatically
        if new_status == ModerationRequest.Status.APPROVED and isinstance(
            req_obj.payload_json, dict
        ):
            payload = req_obj.payload_json
            store = req_obj.store
            updated_fields = []
            for field in (
                "working_hours",
                "phone",
                "telegram_handle",
                "description_uz",
                "description_ru",
            ):
                val = (payload.get(field) or "").strip() if isinstance(payload.get(field), str) else ""
                if val:
                    setattr(store, field, val)
                    updated_fields.append(field)
            if updated_fields:
                store.save()

            if payload.get("request_type") == "promo_request" and payload.get("promo_title_uz"):
                now = timezone.now()
                Promotion.objects.create(
                    store=store,
                    title_uz=payload["promo_title_uz"],
                    title_ru=payload.get("promo_title_ru") or payload["promo_title_uz"],
                    description_uz=payload.get("message") or "",
                    description_ru=payload.get("message") or "",
                    discount_label=payload.get("promo_discount") or "",
                    starts_at=now,
                    ends_at=now + timedelta(days=14),
                    is_active=True,
                )

            if payload.get("request_type") == "product_request" and payload.get("product_name_uz"):
                product = Product.objects.create(
                    store=store,
                    name_uz=payload["product_name_uz"],
                    name_ru=payload.get("product_name_ru") or payload["product_name_uz"],
                    description_uz=payload.get("product_description_uz") or "",
                    description_ru=payload.get("product_description_ru")
                    or payload.get("product_description_uz")
                    or "",
                    price_uzs=int(payload.get("product_price_uzs") or 0),
                    in_stock=bool(payload.get("product_in_stock", True)),
                    is_active=True,
                )
                imgs = payload.get("product_images") or []
                for idx, img_url in enumerate(imgs[:3]):
                    if isinstance(img_url, str) and img_url.strip():
                        ProductImage.objects.create(
                            product=product, image_url=img_url.strip(), order=idx
                        )

        req_obj.mark_reviewed(status=new_status, reviewer=request.user, note=note)
        return Response(ModerationRequestSerializer(req_obj).data)


class PanelAuditLogListView(generics.ListAPIView):
    permission_classes = [IsContentManagerOrAdmin]
    serializer_class = AuditLogSerializer

    def get_queryset(self):
        return AuditLog.objects.select_related("actor")[:100]


class PanelUserListView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        qs = User.objects.select_related("profile", "profile__store").order_by("username")
        if not request.user.is_superuser:
            qs = qs.filter(is_superuser=False)
        return Response(PanelUserSerializer(qs, many=True).data)

    def post(self, request):
        serializer = PanelUserCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if (
            serializer.validated_data["role"] == UserProfile.Role.SUPERADMIN
            and not request.user.is_superuser
        ):
            return Response(
                {"detail": "Only the owner superuser can create Admin accounts."},
                status=status.HTTP_403_FORBIDDEN,
            )
        user = serializer.save()
        AuditLog.objects.create(
            actor=request.user,
            action="user_created",
            target_model="User",
            target_id=str(user.id),
            changes_json={"username": user.username, "role": get_user_role(user)},
        )
        return Response(PanelUserSerializer(user).data, status=status.HTTP_201_CREATED)


class PanelUserDetailView(APIView):
    permission_classes = [IsSuperAdmin]

    def patch(self, request, pk: int):
        target = get_object_or_404(User.objects.select_related("profile", "profile__store"), pk=pk)
        if target.id == request.user.id and request.data.get("is_active") is False:
            return Response(
                {"detail": "You cannot deactivate your own account."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if (
            getattr(settings, "DEMO_SANDBOX_MODE", False)
            and not request.user.is_superuser
            and target.username in DEMO_SANDBOX_USERNAMES
            and request.data.get("is_active") is False
        ):
            return Response(
                {"detail": "Demo tekshiruv akkauntlarini o'chirib qo'yish mumkin emas."},
                status=status.HTTP_403_FORBIDDEN,
            )
        if (
            (target.is_superuser or get_user_role(target) == UserProfile.Role.SUPERADMIN)
            and not request.user.is_superuser
        ):
            return Response(
                {"detail": "Only the owner superuser can modify Admin accounts."},
                status=status.HTTP_403_FORBIDDEN,
            )
        if "is_active" in request.data:
            target.is_active = bool(request.data["is_active"])
            target.save(update_fields=["is_active"])
            if not target.is_active:
                Token.objects.filter(user=target).delete()
            AuditLog.objects.create(
                actor=request.user,
                action="user_status_changed",
                target_model="User",
                target_id=str(target.id),
                changes_json={"username": target.username, "is_active": target.is_active},
            )
        return Response(PanelUserSerializer(target).data)


class TenantMyStoreView(APIView):
    permission_classes = [IsTenant]

    def get(self, request):
        profile = getattr(request.user, "profile", None)
        if not profile or not profile.store_id:
            return Response(
                {"detail": "No store is assigned to this tenant account."},
                status=status.HTTP_404_NOT_FOUND,
            )
        store = profile.store
        promos = PanelPromoSerializer(store.promotions.all()[:20], many=True).data
        products = ProductBriefSerializer(store.products.filter(is_active=True)[:24], many=True).data
        return Response(
            {
                "store": StoreCompactSerializer(store).data,
                "promotions": promos,
                "products": products,
            }
        )


class TenantRequestListCreateView(APIView):
    permission_classes = [IsTenant]

    def _get_store(self, request):
        profile = getattr(request.user, "profile", None)
        if not profile or not profile.store_id:
            return None
        return profile.store

    def get(self, request):
        store = self._get_store(request)
        if not store:
            return Response([], status=status.HTTP_200_OK)
        qs = ModerationRequest.objects.filter(store=store).select_related(
            "store", "store__floor", "reviewed_by"
        )
        return Response(ModerationRequestSerializer(qs, many=True).data)

    def post(self, request):
        store = self._get_store(request)
        if not store:
            return Response(
                {"detail": "No store is assigned to this tenant account."},
                status=status.HTTP_403_FORBIDDEN,
            )
        if _demo_quota_exceeded(request.user, "tenant_request_submitted", 2):
            return Response(
                {
                    "detail": "Demo rejimda har 24 soatda ko'pi bilan 2 ta so'rov yuborish mumkin."
                },
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )
        serializer = TenantSubmissionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        payload = {
            k: v for k, v in serializer.validated_data.items() if v not in ("", None)
        }
        payload["source"] = "tenant_web_cabinet"
        payload["submitted_by_username"] = request.user.username
        req_obj = ModerationRequest.objects.create(
            store=store,
            payload_json=payload,
            status=ModerationRequest.Status.PENDING,
        )
        AuditLog.objects.create(
            actor=request.user,
            action="tenant_request_submitted",
            target_model="ModerationRequest",
            target_id=str(req_obj.id),
            changes_json={"request_type": payload.get("request_type", "store_update")},
        )
        return Response(
            ModerationRequestSerializer(req_obj).data,
            status=status.HTTP_201_CREATED,
        )


class TenantRequestMarkSeenView(APIView):
    permission_classes = [IsTenant]

    def post(self, request, pk: int):
        profile = getattr(request.user, "profile", None)
        if not profile or not profile.store_id:
            return Response(status=status.HTTP_403_FORBIDDEN)
        req_obj = get_object_or_404(ModerationRequest, pk=pk, store=profile.store)
        if not req_obj.seen_by_tenant:
            req_obj.seen_by_tenant = True
            req_obj.save(update_fields=["seen_by_tenant"])
        unread = (
            ModerationRequest.objects.filter(store=profile.store, seen_by_tenant=False)
            .exclude(status=ModerationRequest.Status.PENDING)
            .count()
        )
        return Response({"id": req_obj.id, "seen_by_tenant": True, "unread_requests": unread})


class TenantProductStockToggleView(APIView):
    permission_classes = [IsTenant]

    def patch(self, request, pk: int):
        profile = getattr(request.user, "profile", None)
        if not profile or not profile.store_id:
            return Response(status=status.HTTP_403_FORBIDDEN)
        product = get_object_or_404(Product, pk=pk, store=profile.store)
        update_fields: list[str] = []
        if "stock_qty" in request.data:
            try:
                qty = max(0, int(request.data.get("stock_qty", 0)))
            except (TypeError, ValueError):
                return Response({"detail": "Invalid stock_qty."}, status=status.HTTP_400_BAD_REQUEST)
            product.stock_qty = qty
            product.in_stock = qty > 0
            update_fields.extend(["stock_qty", "in_stock"])
        elif "in_stock" in request.data:
            product.in_stock = bool(request.data.get("in_stock"))
            if not product.in_stock:
                product.stock_qty = 0
                update_fields.append("stock_qty")
            elif product.stock_qty == 0:
                product.stock_qty = 1
                update_fields.append("stock_qty")
            update_fields.append("in_stock")
        else:
            product.in_stock = not product.in_stock
            update_fields.append("in_stock")
        product.save(update_fields=list(set(update_fields)))
        AuditLog.objects.create(
            actor=request.user,
            action="product_stock_updated",
            target_model="Product",
            target_id=str(product.id),
            changes_json={
                "name_uz": product.name_uz,
                "in_stock": product.in_stock,
                "stock_qty": product.stock_qty,
            },
        )
        return Response(ProductBriefSerializer(product).data)


class TenantProductVariantCreateView(APIView):
    permission_classes = [IsTenant]

    def post(self, request, pk: int):
        profile = getattr(request.user, "profile", None)
        if not profile or not profile.store_id:
            return Response(status=status.HTTP_403_FORBIDDEN)
        if _demo_quota_exceeded(request.user, "product_variant_created", 4):
            return Response(
                {
                    "detail": "Demo rejimda har 24 soatda ko'pi bilan 4 ta variant qo'shish mumkin."
                },
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )
        product = get_object_or_404(Product, pk=pk, store=profile.store)
        label_uz = str(request.data.get("label_uz") or "").strip()[:60]
        label_ru = str(request.data.get("label_ru") or label_uz).strip()[:60]
        if not label_uz:
            return Response(
                {"detail": "Variant label_uz is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            price_uzs = max(0, int(request.data.get("price_uzs", product.price_uzs)))
            stock_qty = max(0, int(request.data.get("stock_qty", 10)))
        except (TypeError, ValueError):
            return Response(
                {"detail": "Invalid price_uzs or stock_qty."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        next_order = product.variants.count()
        variant = ProductVariant.objects.create(
            product=product,
            label_uz=label_uz,
            label_ru=label_ru,
            price_uzs=price_uzs,
            stock_qty=stock_qty,
            order=next_order,
        )
        AuditLog.objects.create(
            actor=request.user,
            action="product_variant_created",
            target_model="ProductVariant",
            target_id=str(variant.id),
            changes_json={
                "product_id": product.id,
                "label_uz": variant.label_uz,
                "price_uzs": variant.price_uzs,
                "stock_qty": variant.stock_qty,
            },
        )
        return Response(
            ProductBriefSerializer(product).data, status=status.HTTP_201_CREATED
        )


class TenantProductVariantDetailView(APIView):
    permission_classes = [IsTenant]

    def patch(self, request, pk: int, variant_id: int):
        profile = getattr(request.user, "profile", None)
        if not profile or not profile.store_id:
            return Response(status=status.HTTP_403_FORBIDDEN)
        product = get_object_or_404(Product, pk=pk, store=profile.store)
        variant = get_object_or_404(ProductVariant, pk=variant_id, product=product)
        if "label_uz" in request.data:
            lbl = str(request.data.get("label_uz") or "").strip()[:60]
            if lbl:
                variant.label_uz = lbl
        if "label_ru" in request.data:
            lbl_ru = str(request.data.get("label_ru") or "").strip()[:60]
            if lbl_ru:
                variant.label_ru = lbl_ru
        if "price_uzs" in request.data:
            try:
                variant.price_uzs = max(0, int(request.data["price_uzs"]))
            except (TypeError, ValueError):
                return Response({"detail": "Invalid price_uzs."}, status=status.HTTP_400_BAD_REQUEST)
        if "stock_qty" in request.data:
            try:
                variant.stock_qty = max(0, int(request.data["stock_qty"]))
            except (TypeError, ValueError):
                return Response({"detail": "Invalid stock_qty."}, status=status.HTTP_400_BAD_REQUEST)
        variant.save()
        AuditLog.objects.create(
            actor=request.user,
            action="product_variant_updated",
            target_model="ProductVariant",
            target_id=str(variant.id),
            changes_json={
                "product_id": product.id,
                "label_uz": variant.label_uz,
                "price_uzs": variant.price_uzs,
                "stock_qty": variant.stock_qty,
            },
        )
        return Response(ProductBriefSerializer(product).data)

    def delete(self, request, pk: int, variant_id: int):
        profile = getattr(request.user, "profile", None)
        if not profile or not profile.store_id:
            return Response(status=status.HTTP_403_FORBIDDEN)
        product = get_object_or_404(Product, pk=pk, store=profile.store)
        variant = get_object_or_404(ProductVariant, pk=variant_id, product=product)
        deleted_label = variant.label_uz
        variant.delete()
        AuditLog.objects.create(
            actor=request.user,
            action="product_variant_deleted",
            target_model="ProductVariant",
            target_id=str(variant_id),
            changes_json={"product_id": product.id, "label_uz": deleted_label},
        )
        return Response(ProductBriefSerializer(product).data)


class PanelOrderListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        from apps.directory.models import Order
        from apps.directory.serializers import OrderSerializer

        profile = getattr(request.user, "profile", None)
        if not profile:
            return Response(status=status.HTTP_403_FORBIDDEN)

        qs = (
            Order.objects.select_related("store", "store__floor", "store__category")
            .prefetch_related("items")
            .order_by("-created_at")
        )
        if profile.role == "tenant":
            if not profile.store_id:
                return Response([])
            qs = qs.filter(store=profile.store)
        elif profile.role not in ("superadmin", "content_manager", "analyst"):
            return Response(status=status.HTTP_403_FORBIDDEN)

        status_filter = request.query_params.get("status", "").strip()
        if status_filter:
            qs = qs.filter(status=status_filter)

        return Response(OrderSerializer(qs[:100], many=True).data)


class PanelOrderStatusView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def patch(self, request, pk: int):
        from apps.directory.models import Order
        from apps.directory.serializers import OrderSerializer

        profile = getattr(request.user, "profile", None)
        if not profile:
            return Response(status=status.HTTP_403_FORBIDDEN)

        qs = (
            Order.objects.select_for_update()
            .select_related("store", "store__floor", "store__category")
            .prefetch_related("items")
        )
        if profile.role == "tenant":
            if not profile.store_id:
                return Response(status=status.HTTP_403_FORBIDDEN)
            order = get_object_or_404(qs, pk=pk, store=profile.store)
        elif profile.role in ("superadmin", "content_manager"):
            order = get_object_or_404(qs, pk=pk)
        else:
            return Response(status=status.HTTP_403_FORBIDDEN)

        next_status = str(request.data.get("status", "")).strip()
        valid_statuses = {c[0] for c in Order.Status.choices}
        if next_status not in valid_statuses:
            return Response({"detail": "Invalid status."}, status=status.HTTP_400_BAD_REQUEST)

        prev_status = order.status
        reject_reason = str(request.data.get("reject_reason", "")).strip()[:200]
        if next_status == Order.Status.CANCELLED and reject_reason:
            order.reject_reason = reject_reason
        order.status = next_status
        update_cols = ["status", "reject_reason", "updated_at"]

        # Restore inventory AND auto-refund demo payments if cancelling/expiring an active order
        if prev_status not in (Order.Status.CANCELLED, Order.Status.EXPIRED) and next_status in (
            Order.Status.CANCELLED,
            Order.Status.EXPIRED,
        ):
            for it in order.items.select_related("product", "variant"):
                if it.variant_id:
                    it.variant.stock_qty += it.quantity
                    it.variant.save(update_fields=["stock_qty"])
                elif it.product_id:
                    it.product.stock_qty += it.quantity
                    it.product.in_stock = it.product.stock_qty > 0
                    it.product.save(update_fields=["stock_qty", "in_stock"])

            if order.payment_status == Order.PaymentStatus.PAID_DEMO:
                from apps.directory.models import PaymentTransaction

                order.payment_status = Order.PaymentStatus.REFUNDED_DEMO
                update_cols.append("payment_status")
                PaymentTransaction.objects.filter(
                    order=order, status=PaymentTransaction.Status.PAID_DEMO
                ).update(status=PaymentTransaction.Status.REFUNDED)

        order.save(update_fields=update_cols)

        AuditLog.objects.create(
            actor=request.user,
            action="order_status_updated",
            target_model="Order",
            target_id=order.code,
            changes_json={"status": next_status, "reject_reason": order.reject_reason},
        )
        return Response(OrderSerializer(order).data)


class PanelProductImportView(APIView):
    """Bulk import or update products from a CSV or Excel (.xlsx) file (TZ §8)."""

    permission_classes = [IsContentManagerOrAdmin]
    parser_classes = [MultiPartParser]

    def post(self, request):
        upload = request.FILES.get("file")
        if not upload:
            return Response(
                {"detail": "Please upload a .csv or .xlsx file in the 'file' field."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            rows = parse_spreadsheet_rows(upload.read(), upload.name or "")
        except SpreadsheetImportError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        stores_by_slug = {s.slug.lower(): s for s in Store.objects.all()}
        created = 0
        updated = 0
        errors: list[dict[str, object]] = []

        with transaction.atomic():
            for idx, row in enumerate(rows, start=2):
                slug = (row.get("store_slug") or "").strip().lower()
                name_uz = (row.get("name_uz") or "").strip()[:140]
                name_ru = (row.get("name_ru") or name_uz).strip()[:140]
                desc_uz = (row.get("description_uz") or "").strip()[:600]
                desc_ru = (row.get("description_ru") or desc_uz).strip()[:600]
                raw_price = (row.get("price_uzs") or "").replace(" ", "").replace(",", "")
                raw_stock = (row.get("in_stock") or "true").strip().lower()

                store = stores_by_slug.get(slug)
                if not store:
                    errors.append({"row": idx, "error": f"Unknown store_slug '{slug}'"})
                    continue
                if not name_uz:
                    errors.append({"row": idx, "error": "name_uz is required"})
                    continue
                try:
                    price_uzs = int(float(raw_price))
                    if price_uzs < 0:
                        raise ValueError("negative")
                except (TypeError, ValueError):
                    errors.append({"row": idx, "error": f"Invalid price_uzs '{raw_price}'"})
                    continue

                in_stock = raw_stock not in ("0", "false", "no", "yo'q", "yoq", "нет")
                _, was_created = Product.objects.update_or_create(
                    store=store,
                    name_uz=name_uz,
                    defaults={
                        "name_ru": name_ru,
                        "description_uz": desc_uz,
                        "description_ru": desc_ru,
                        "price_uzs": price_uzs,
                        "in_stock": in_stock,
                    },
                )
                if was_created:
                    created += 1
                else:
                    updated += 1

        AuditLog.objects.create(
            actor=request.user,
            action="products_imported",
            target_model="Product",
            target_id=upload.name or "import",
            changes_json={
                "filename": upload.name or "",
                "created": created,
                "updated": updated,
                "error_count": len(errors),
            },
        )
        return Response(
            {
                "created": created,
                "updated": updated,
                "errors": errors[:50],
            },
            status=status.HTTP_200_OK,
        )

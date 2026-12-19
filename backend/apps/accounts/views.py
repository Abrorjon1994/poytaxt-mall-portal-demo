from datetime import timedelta

from django.contrib.auth import authenticate, get_user_model
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.authtoken.models import Token
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.analytics.models import AnalyticsEvent
from apps.directory.models import Promotion, Store
from apps.moderation.models import AuditLog, ModerationRequest

from .models import UserProfile, get_user_role
from .permissions import IsContentManagerOrAdmin, IsSuperAdmin, IsTenant
from .serializers import (
    AuditLogSerializer,
    CurrentUserSerializer,
    ModerationRequestSerializer,
    ModerationReviewSerializer,
    PanelPromoSerializer,
    PanelStoreReadSerializer,
    PanelStoreWriteSerializer,
    PanelUserSerializer,
    StoreCompactSerializer,
    TenantSubmissionSerializer,
)

User = get_user_model()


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
            return Response(
                {
                    "role": role,
                    "store": StoreCompactSerializer(store).data,
                    "pending_requests": ModerationRequest.objects.filter(
                        store=store, status=ModerationRequest.Status.PENDING
                    ).count(),
                    "active_promos": store.promotions.active_now().count(),
                    "store_views_7d": AnalyticsEvent.objects.filter(
                        store=store,
                        event_type=AnalyticsEvent.EventType.STORE_VIEW,
                        created_at__gte=timezone.now() - timedelta(days=7),
                    ).count(),
                }
            )

        return Response(
            {
                "role": role,
                "total_stores": Store.objects.filter(is_active=True).count(),
                "active_promos": Promotion.objects.active_now().count(),
                "pending_moderation": ModerationRequest.objects.filter(
                    status=ModerationRequest.Status.PENDING
                ).count(),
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
        store = serializer.save()
        AuditLog.objects.create(
            actor=self.request.user,
            action="store_updated",
            target_model="Store",
            target_id=str(store.id),
            changes_json={"name": store.name, "is_active": store.is_active},
        )


class PanelPromoListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsContentManagerOrAdmin]
    serializer_class = PanelPromoSerializer
    queryset = Promotion.objects.select_related("store").order_by("-created_at")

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

        req_obj.mark_reviewed(status=new_status, reviewer=request.user, note=note)
        return Response(ModerationRequestSerializer(req_obj).data)


class PanelAuditLogListView(generics.ListAPIView):
    permission_classes = [IsContentManagerOrAdmin]
    serializer_class = AuditLogSerializer

    def get_queryset(self):
        return AuditLog.objects.select_related("actor")[:100]


class PanelUserListView(generics.ListAPIView):
    permission_classes = [IsSuperAdmin]
    serializer_class = PanelUserSerializer

    def get_queryset(self):
        return User.objects.select_related("profile", "profile__store").order_by("username")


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
        return Response(
            {
                "store": StoreCompactSerializer(store).data,
                "promotions": promos,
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
        return Response(
            ModerationRequestSerializer(req_obj).data,
            status=status.HTTP_201_CREATED,
        )

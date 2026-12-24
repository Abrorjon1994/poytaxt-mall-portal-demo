from django.contrib.auth import get_user_model
from rest_framework import serializers

from apps.directory.models import Category, Floor, Promotion, Store
from apps.moderation.models import AuditLog, ModerationRequest

from .models import UserProfile, get_user_role

User = get_user_model()


class StoreCompactSerializer(serializers.ModelSerializer):
    floor_number = serializers.IntegerField(source="floor.number", read_only=True)
    category_name_uz = serializers.CharField(source="category.name_uz", read_only=True)
    category_name_ru = serializers.CharField(source="category.name_ru", read_only=True)

    class Meta:
        model = Store
        fields = [
            "id",
            "slug",
            "name",
            "zone_id",
            "floor_number",
            "category_name_uz",
            "category_name_ru",
            "working_hours",
            "phone",
            "telegram_handle",
            "description_uz",
            "description_ru",
            "is_active",
        ]


class CurrentUserSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()
    store = serializers.SerializerMethodField()
    full_name = serializers.SerializerMethodField()
    telegram_id = serializers.SerializerMethodField()
    is_superuser = serializers.BooleanField(read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "full_name",
            "role",
            "is_superuser",
            "telegram_id",
            "store",
        ]

    def get_role(self, obj) -> str:
        return get_user_role(obj)

    def get_full_name(self, obj) -> str:
        return obj.get_full_name().strip() or obj.username

    def get_telegram_id(self, obj):
        profile = getattr(obj, "profile", None)
        return profile.telegram_id if profile else None

    def get_store(self, obj):
        profile = getattr(obj, "profile", None)
        if profile and profile.store_id:
            return StoreCompactSerializer(profile.store).data
        return None


class PanelStoreWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Store
        fields = [
            "id",
            "slug",
            "name",
            "category",
            "floor",
            "zone_id",
            "description_uz",
            "description_ru",
            "working_hours",
            "phone",
            "telegram_handle",
            "keywords",
            "is_active",
            "deactivation_reason",
        ]


class PanelStoreReadSerializer(serializers.ModelSerializer):
    floor_number = serializers.IntegerField(source="floor.number", read_only=True)
    category_id = serializers.IntegerField(source="category.id", read_only=True)
    category_name_uz = serializers.CharField(source="category.name_uz", read_only=True)
    category_name_ru = serializers.CharField(source="category.name_ru", read_only=True)

    class Meta:
        model = Store
        fields = [
            "id",
            "slug",
            "name",
            "zone_id",
            "floor",
            "floor_number",
            "category",
            "category_id",
            "category_name_uz",
            "category_name_ru",
            "description_uz",
            "description_ru",
            "working_hours",
            "phone",
            "telegram_handle",
            "keywords",
            "is_active",
            "deactivation_reason",
            "updated_at",
        ]


class PanelPromoSerializer(serializers.ModelSerializer):
    store_name = serializers.CharField(source="store.name", read_only=True)
    store_slug = serializers.CharField(source="store.slug", read_only=True)
    is_currently_active = serializers.BooleanField(read_only=True)

    class Meta:
        model = Promotion
        fields = [
            "id",
            "store",
            "store_name",
            "store_slug",
            "title_uz",
            "title_ru",
            "description_uz",
            "description_ru",
            "discount_label",
            "starts_at",
            "ends_at",
            "is_active",
            "is_currently_active",
            "created_at",
        ]


class ModerationRequestSerializer(serializers.ModelSerializer):
    store_name = serializers.CharField(source="store.name", read_only=True)
    store_slug = serializers.CharField(source="store.slug", read_only=True)
    floor_number = serializers.IntegerField(source="store.floor.number", read_only=True)
    reviewed_by_username = serializers.CharField(
        source="reviewed_by.username", read_only=True, default=""
    )

    class Meta:
        model = ModerationRequest
        fields = [
            "id",
            "store",
            "store_name",
            "store_slug",
            "floor_number",
            "submitted_by_tg_id",
            "payload_json",
            "status",
            "reviewed_by_username",
            "review_note",
            "seen_by_tenant",
            "created_at",
            "reviewed_at",
        ]
        read_only_fields = [
            "id",
            "status",
            "reviewed_by_username",
            "review_note",
            "seen_by_tenant",
            "created_at",
            "reviewed_at",
        ]


class ModerationReviewSerializer(serializers.Serializer):
    status = serializers.ChoiceField(
        choices=[ModerationRequest.Status.APPROVED, ModerationRequest.Status.REJECTED]
    )
    note = serializers.CharField(required=False, allow_blank=True, default="")


class TenantSubmissionSerializer(serializers.Serializer):
    request_type = serializers.ChoiceField(
        choices=["store_update", "promo_request", "product_request"],
        default="store_update",
    )
    working_hours = serializers.CharField(required=False, allow_blank=True, max_length=60)
    phone = serializers.CharField(required=False, allow_blank=True, max_length=32)
    telegram_handle = serializers.CharField(required=False, allow_blank=True, max_length=64)
    description_uz = serializers.CharField(required=False, allow_blank=True, max_length=600)
    description_ru = serializers.CharField(required=False, allow_blank=True, max_length=600)
    promo_title_uz = serializers.CharField(required=False, allow_blank=True, max_length=160)
    promo_title_ru = serializers.CharField(required=False, allow_blank=True, max_length=160)
    promo_discount = serializers.CharField(required=False, allow_blank=True, max_length=40)
    product_name_uz = serializers.CharField(required=False, allow_blank=True, max_length=140)
    product_name_ru = serializers.CharField(required=False, allow_blank=True, max_length=140)
    product_description_uz = serializers.CharField(required=False, allow_blank=True, max_length=500)
    product_description_ru = serializers.CharField(required=False, allow_blank=True, max_length=500)
    product_price_uzs = serializers.IntegerField(required=False, min_value=0)
    product_in_stock = serializers.BooleanField(required=False, default=True)
    product_images = serializers.ListField(
        child=serializers.CharField(max_length=300),
        required=False,
        max_length=3,
        default=list,
    )
    message = serializers.CharField(required=False, allow_blank=True, max_length=500)


class AuditLogSerializer(serializers.ModelSerializer):
    actor_username = serializers.CharField(
        source="actor.username", read_only=True, default="system"
    )

    class Meta:
        model = AuditLog
        fields = [
            "id",
            "actor_username",
            "action",
            "target_model",
            "target_id",
            "changes_json",
            "created_at",
        ]


class PanelUserSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()
    store_name = serializers.SerializerMethodField()
    full_name = serializers.SerializerMethodField()
    is_superuser = serializers.BooleanField(read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "full_name",
            "role",
            "is_superuser",
            "store_name",
            "is_active",
        ]

    def get_role(self, obj) -> str:
        return get_user_role(obj)

    def get_full_name(self, obj) -> str:
        return obj.get_full_name().strip() or obj.username

    def get_store_name(self, obj) -> str:
        profile = getattr(obj, "profile", None)
        return profile.store.name if profile and profile.store_id else ""


class PanelUserCreateSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    full_name = serializers.CharField(max_length=150, required=False, allow_blank=True, default="")
    email = serializers.EmailField(required=False, allow_blank=True, default="")
    password = serializers.CharField(min_length=6, write_only=True)
    role = serializers.ChoiceField(choices=UserProfile.Role.choices)
    store_id = serializers.IntegerField(required=False, allow_null=True)

    def validate_username(self, value: str) -> str:
        cleaned = value.strip()
        if User.objects.filter(username__iexact=cleaned).exists():
            raise serializers.ValidationError("This username already exists.")
        return cleaned

    def validate(self, attrs):
        role = attrs["role"]
        store_id = attrs.get("store_id")
        if role == UserProfile.Role.TENANT:
            if not store_id or not Store.objects.filter(pk=store_id).exists():
                raise serializers.ValidationError(
                    {"store_id": "Tenant role requires a valid store."}
                )
        return attrs

    def create(self, validated_data):
        role = validated_data["role"]
        store_id = validated_data.get("store_id")
        # Panel-created accounts never receive Django superuser / /dev-console/ access.
        # Only the single owner created via `createsuperuser` holds is_superuser=True.
        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data.get("email", ""),
            password=validated_data["password"],
            first_name=validated_data.get("full_name", "").strip(),
            is_staff=False,
            is_superuser=False,
        )
        store = Store.objects.filter(pk=store_id).first() if role == UserProfile.Role.TENANT else None
        UserProfile.objects.create(user=user, role=role, store=store)
        return user

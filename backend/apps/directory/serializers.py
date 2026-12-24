from rest_framework import serializers

from .models import (
    Category,
    Event,
    Feedback,
    Floor,
    Order,
    OrderItem,
    PaymentTransaction,
    Product,
    ProductVariant,
    Promotion,
    Store,
)


class FloorSerializer(serializers.ModelSerializer):
    store_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Floor
        fields = ["id", "number", "name_uz", "name_ru", "svg_map_key", "store_count"]


class CategorySerializer(serializers.ModelSerializer):
    store_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Category
        fields = ["id", "slug", "name_uz", "name_ru", "icon", "order", "store_count"]


class PromotionBriefSerializer(serializers.ModelSerializer):
    class Meta:
        model = Promotion
        fields = [
            "id",
            "title_uz",
            "title_ru",
            "description_uz",
            "description_ru",
            "discount_label",
            "banner_url",
            "starts_at",
            "ends_at",
        ]


class StoreSummarySerializer(serializers.ModelSerializer):
    floor_number = serializers.IntegerField(source="floor.number", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)

    class Meta:
        model = Store
        fields = ["id", "slug", "name", "zone_id", "floor_number", "category_slug"]


class PromotionSerializer(serializers.ModelSerializer):
    store = StoreSummarySerializer(read_only=True)

    class Meta:
        model = Promotion
        fields = [
            "id",
            "store",
            "title_uz",
            "title_ru",
            "description_uz",
            "description_ru",
            "discount_label",
            "banner_url",
            "starts_at",
            "ends_at",
        ]


class StoreListSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    floor = FloorSerializer(read_only=True)
    active_promo_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Store
        fields = [
            "id",
            "slug",
            "name",
            "category",
            "floor",
            "zone_id",
            "working_hours",
            "phone",
            "telegram_handle",
            "logo_url",
            "cover_url",
            "active_promo_count",
        ]


class ProductVariantSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductVariant
        fields = ["id", "label_uz", "label_ru", "price_uzs", "stock_qty", "order"]


class ProductBriefSerializer(serializers.ModelSerializer):
    images = serializers.SerializerMethodField()
    variants = ProductVariantSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "name_uz",
            "name_ru",
            "description_uz",
            "description_ru",
            "price_uzs",
            "stock_qty",
            "in_stock",
            "images",
            "variants",
        ]

    def get_images(self, obj: Product) -> list[str]:
        return [img.image_url for img in obj.images.all()[:3]]


class ProductCatalogSerializer(ProductBriefSerializer):
    store = StoreSummarySerializer(read_only=True)

    class Meta(ProductBriefSerializer.Meta):
        fields = ProductBriefSerializer.Meta.fields + ["store"]


class ProductDetailSerializer(ProductCatalogSerializer):
    related_products = serializers.SerializerMethodField()

    class Meta(ProductCatalogSerializer.Meta):
        fields = ProductCatalogSerializer.Meta.fields + ["related_products"]

    def get_related_products(self, obj: Product):
        qs = (
            Product.objects.filter(store=obj.store, is_active=True)
            .exclude(pk=obj.pk)
            .prefetch_related("images", "variants")[:4]
        )
        return ProductBriefSerializer(qs, many=True).data


class EventSerializer(serializers.ModelSerializer):
    class Meta:
        model = Event
        fields = [
            "id",
            "title_uz",
            "title_ru",
            "description_uz",
            "description_ru",
            "location_uz",
            "location_ru",
            "event_type",
            "image_url",
            "starts_at",
            "ends_at",
        ]


class FeedbackCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Feedback
        fields = ["id", "name", "phone", "topic", "message", "created_at"]
        read_only_fields = ["id", "created_at"]

    def validate_name(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError("Name must be at least 2 characters.")
        return cleaned

    def validate_message(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 5:
            raise serializers.ValidationError("Message must be at least 5 characters.")
        return cleaned


class OrderItemSerializer(serializers.ModelSerializer):
    line_total_uzs = serializers.IntegerField(read_only=True)

    class Meta:
        model = OrderItem
        fields = [
            "id",
            "product_id",
            "variant_id",
            "product_name_uz",
            "product_name_ru",
            "variant_label_uz",
            "variant_label_ru",
            "unit_price_uzs",
            "quantity",
            "line_total_uzs",
        ]


class OrderSerializer(serializers.ModelSerializer):
    store = StoreSummarySerializer(read_only=True)
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "code",
            "store",
            "customer_name",
            "customer_phone",
            "fulfillment_type",
            "delivery_address",
            "note",
            "payment_method",
            "payment_status",
            "subtotal_uzs",
            "delivery_fee_uzs",
            "total_uzs",
            "status",
            "reject_reason",
            "expires_at",
            "created_at",
            "updated_at",
            "items",
        ]


class OrderItemInputSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1)
    variant_id = serializers.IntegerField(min_value=1, required=False, allow_null=True)
    quantity = serializers.IntegerField(min_value=1, max_value=20)


class OrderCreateSerializer(serializers.Serializer):
    customer_name = serializers.CharField(max_length=120)
    customer_phone = serializers.CharField(max_length=40)
    fulfillment_type = serializers.ChoiceField(
        choices=Order.FulfillmentType.choices, default=Order.FulfillmentType.PICKUP
    )
    delivery_address = serializers.CharField(max_length=260, required=False, allow_blank=True, default="")
    note = serializers.CharField(max_length=300, required=False, allow_blank=True, default="")
    payment_method = serializers.ChoiceField(
        choices=Order.PaymentMethod.choices, default=Order.PaymentMethod.ON_PICKUP
    )
    items = OrderItemInputSerializer(many=True, allow_empty=False)

    def validate_customer_name(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError("Name must be at least 2 characters.")
        return cleaned

    def validate_customer_phone(self, value: str) -> str:
        digits = "".join(ch for ch in value if ch.isdigit())
        if len(digits) < 7:
            raise serializers.ValidationError("Enter a valid phone number.")
        return value.strip()

    def validate(self, attrs):
        if attrs["fulfillment_type"] == Order.FulfillmentType.DELIVERY and not attrs.get("delivery_address", "").strip():
            raise serializers.ValidationError({"delivery_address": "Delivery address is required."})
        return attrs


class StoreDetailSerializer(StoreListSerializer):
    active_promotions = serializers.SerializerMethodField()
    products = serializers.SerializerMethodField()

    class Meta(StoreListSerializer.Meta):
        fields = StoreListSerializer.Meta.fields + [
            "description_uz",
            "description_ru",
            "keywords",
            "active_promotions",
            "products",
        ]

    def get_active_promotions(self, obj: Store):
        qs = obj.promotions.active_now()
        return PromotionBriefSerializer(qs, many=True).data

    def get_products(self, obj: Store):
        qs = obj.products.filter(is_active=True)[:24]
        return ProductBriefSerializer(qs, many=True).data

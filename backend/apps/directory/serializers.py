from rest_framework import serializers

from .models import Category, Floor, Product, Promotion, Store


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


class ProductBriefSerializer(serializers.ModelSerializer):
    images = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id",
            "name_uz",
            "name_ru",
            "description_uz",
            "description_ru",
            "price_uzs",
            "in_stock",
            "images",
        ]

    def get_images(self, obj: Product) -> list[str]:
        return [img.image_url for img in obj.images.all()[:3]]


class ProductCatalogSerializer(ProductBriefSerializer):
    store = StoreSummarySerializer(read_only=True)

    class Meta(ProductBriefSerializer.Meta):
        fields = ProductBriefSerializer.Meta.fields + ["store"]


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

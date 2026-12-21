from django.conf import settings
from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import generics
from rest_framework.decorators import api_view, throttle_classes
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

from .models import Category, Event, Feedback, Floor, Product, Promotion, Store
from .serializers import (
    CategorySerializer,
    EventSerializer,
    FeedbackCreateSerializer,
    FloorSerializer,
    ProductCatalogSerializer,
    PromotionSerializer,
    StoreDetailSerializer,
    StoreListSerializer,
)
from .translit import normalize_search_text


def _read_version() -> str:
    version_file = settings.REPO_ROOT / "VERSION"
    if version_file.is_file():
        return version_file.read_text(encoding="utf-8").strip()
    return "0.0.0"


@api_view(["GET"])
@throttle_classes([])
def health_check(_request):
    return Response({"status": "ok", "version": _read_version()})


class FloorListView(generics.ListAPIView):
    serializer_class = FloorSerializer

    def get_queryset(self):
        return Floor.objects.filter(is_active=True).annotate(
            store_count=Count("stores", filter=Q(stores__is_active=True))
        )


class CategoryListView(generics.ListAPIView):
    serializer_class = CategorySerializer

    def get_queryset(self):
        return Category.objects.annotate(
            store_count=Count("stores", filter=Q(stores__is_active=True))
        )


class StoreListView(generics.ListAPIView):
    serializer_class = StoreListSerializer

    def get_queryset(self):
        now = timezone.now()
        active_promo_filter = Q(
            promotions__is_active=True,
            promotions__starts_at__lte=now,
            promotions__ends_at__gte=now,
        )
        qs = (
            Store.objects.filter(is_active=True, floor__is_active=True)
            .select_related("category", "floor")
            .annotate(active_promo_count=Count("promotions", filter=active_promo_filter))
        )

        category_slug = self.request.query_params.get("category", "").strip()
        if category_slug:
            qs = qs.filter(category__slug=category_slug)

        floor_param = self.request.query_params.get("floor", "").strip()
        if floor_param.isdigit():
            qs = qs.filter(floor__number=int(floor_param))

        has_promo = self.request.query_params.get("has_promo", "").strip().lower()
        if has_promo in ("1", "true", "yes"):
            qs = qs.filter(active_promo_count__gt=0)

        raw_query = self.request.query_params.get("q", "").strip()
        if raw_query:
            normalized = normalize_search_text(raw_query)
            for token in normalized.split():
                qs = qs.filter(search_text__icontains=token)

        return qs


class StoreDetailView(generics.RetrieveAPIView):
    serializer_class = StoreDetailSerializer
    lookup_field = "slug"

    def get_queryset(self):
        now = timezone.now()
        active_promo_filter = Q(
            promotions__is_active=True,
            promotions__starts_at__lte=now,
            promotions__ends_at__gte=now,
        )
        return (
            Store.objects.filter(is_active=True, floor__is_active=True)
            .select_related("category", "floor")
            .annotate(active_promo_count=Count("promotions", filter=active_promo_filter))
        )


class PromotionListView(generics.ListAPIView):
    serializer_class = PromotionSerializer

    def get_queryset(self):
        qs = Promotion.objects.active_now().select_related("store", "store__floor")
        store_slug = self.request.query_params.get("store", "").strip()
        if store_slug:
            qs = qs.filter(store__slug=store_slug)
        return qs


class ProductListView(generics.ListAPIView):
    serializer_class = ProductCatalogSerializer

    def get_queryset(self):
        qs = (
            Product.objects.filter(
                is_active=True,
                store__is_active=True,
                store__floor__is_active=True,
            )
            .select_related("store", "store__floor", "store__category")
            .prefetch_related("images")
        )

        category_slug = self.request.query_params.get("category", "").strip()
        if category_slug:
            qs = qs.filter(store__category__slug=category_slug)

        floor_param = self.request.query_params.get("floor", "").strip()
        if floor_param.isdigit():
            qs = qs.filter(store__floor__number=int(floor_param))

        store_slug = self.request.query_params.get("store", "").strip()
        if store_slug:
            qs = qs.filter(store__slug=store_slug)

        in_stock = self.request.query_params.get("in_stock", "").strip().lower()
        if in_stock in ("1", "true", "yes"):
            qs = qs.filter(in_stock=True)

        min_price = self.request.query_params.get("min_price", "").strip()
        if min_price.isdigit():
            qs = qs.filter(price_uzs__gte=int(min_price))

        max_price = self.request.query_params.get("max_price", "").strip()
        if max_price.isdigit():
            qs = qs.filter(price_uzs__lte=int(max_price))

        raw_query = self.request.query_params.get("q", "").strip()
        if raw_query:
            normalized = normalize_search_text(raw_query)
            # Filter cleanly in Python with transliteration so Cyrillic & Latin both match
            tokens = normalized.split()
            matched_ids = []
            for p in qs:
                haystack = normalize_search_text(
                    f"{p.name_uz} {p.name_ru} {p.description_uz} {p.description_ru} "
                    f"{p.store.name} {p.store.category.name_uz} {p.store.category.name_ru}"
                )
                if all(tok in haystack for tok in tokens):
                    matched_ids.append(p.id)
            qs = qs.filter(id__in=matched_ids)

        sort = self.request.query_params.get("sort", "").strip().lower()
        if sort == "price_asc":
            qs = qs.order_by("price_uzs", "name_uz")
        elif sort == "price_desc":
            qs = qs.order_by("-price_uzs", "name_uz")
        else:
            qs = qs.order_by("-in_stock", "name_uz")

        return qs


class EventListView(generics.ListAPIView):
    serializer_class = EventSerializer

    def get_queryset(self):
        now = timezone.now()
        return Event.objects.filter(is_active=True, ends_at__gte=now).order_by("starts_at")


class FeedbackRateThrottle(AnonRateThrottle):
    rate = "10/hour"


class FeedbackCreateView(generics.CreateAPIView):
    queryset = Feedback.objects.all()
    serializer_class = FeedbackCreateSerializer
    throttle_classes = [FeedbackRateThrottle]

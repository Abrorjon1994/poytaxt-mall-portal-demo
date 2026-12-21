from collections import defaultdict
from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.decorators import api_view, throttle_classes
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from .models import (
    Category,
    Event,
    Feedback,
    Floor,
    Order,
    OrderItem,
    Product,
    Promotion,
    Store,
    generate_order_code,
)
from .serializers import (
    CategorySerializer,
    EventSerializer,
    FeedbackCreateSerializer,
    FloorSerializer,
    OrderCreateSerializer,
    OrderSerializer,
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


class OrderRateThrottle(AnonRateThrottle):
    rate = "15/hour"


DELIVERY_FEE_UZS = 25000


class OrderCreateView(APIView):
    """Public guest checkout: validates live stock/prices server-side and auto-splits by store."""

    throttle_classes = [OrderRateThrottle]

    @transaction.atomic
    def post(self, request):
        serializer = OrderCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        # Consolidate duplicate product IDs in cart
        qty_by_product: dict[int, int] = defaultdict(int)
        for item in data["items"]:
            qty_by_product[item["product_id"]] += item["quantity"]

        products = list(
            Product.objects.filter(
                id__in=qty_by_product.keys(),
                is_active=True,
                in_stock=True,
                store__is_active=True,
            ).select_related("store", "store__floor", "store__category")
        )
        if len(products) != len(qty_by_product):
            return Response(
                {"detail": "One or more selected products are unavailable or out of stock."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Auto-split multi-store carts so each tenant receives only their own order
        by_store: dict[int, list[Product]] = defaultdict(list)
        for p in products:
            by_store[p.store_id].append(p)

        now = timezone.now()
        is_delivery = data["fulfillment_type"] == Order.FulfillmentType.DELIVERY
        is_demo_paid = data["payment_method"] in (
            Order.PaymentMethod.CLICK_DEMO,
            Order.PaymentMethod.PAYME_DEMO,
        )
        created_orders: list[Order] = []

        for store_products in by_store.values():
            store = store_products[0].store
            subtotal = sum(p.price_uzs * qty_by_product[p.id] for p in store_products)
            delivery_fee = DELIVERY_FEE_UZS if is_delivery else 0
            order = Order.objects.create(
                code=generate_order_code(),
                store=store,
                customer_name=data["customer_name"],
                customer_phone=data["customer_phone"],
                fulfillment_type=data["fulfillment_type"],
                delivery_address=data.get("delivery_address", "").strip(),
                note=data.get("note", "").strip(),
                payment_method=data["payment_method"],
                payment_status=(
                    Order.PaymentStatus.PAID_DEMO if is_demo_paid else Order.PaymentStatus.UNPAID
                ),
                subtotal_uzs=subtotal,
                delivery_fee_uzs=delivery_fee,
                total_uzs=subtotal + delivery_fee,
                status=Order.Status.NEW,
                expires_at=(now + timedelta(hours=24)) if not is_delivery else None,
            )
            for p in store_products:
                OrderItem.objects.create(
                    order=order,
                    product=p,
                    product_name_uz=p.name_uz,
                    product_name_ru=p.name_ru,
                    unit_price_uzs=p.price_uzs,
                    quantity=qty_by_product[p.id],
                )
            created_orders.append(order)

        out = OrderSerializer(created_orders, many=True).data
        return Response({"orders": out}, status=status.HTTP_201_CREATED)


class OrderTrackView(APIView):
    """Public order lookup by code (e.g. PX-1001)."""

    def get(self, request):
        raw_code = request.query_params.get("code", "").strip().lstrip("#").upper()
        if not raw_code:
            return Response({"detail": "Order code is required."}, status=status.HTTP_400_BAD_REQUEST)
        order = (
            Order.objects.filter(code__iexact=raw_code)
            .select_related("store", "store__floor", "store__category")
            .prefetch_related("items")
            .first()
        )
        if not order:
            return Response({"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response(OrderSerializer(order).data)

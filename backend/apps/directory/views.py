from collections import defaultdict
from datetime import timedelta
import hashlib

from django.conf import settings
from django.db import connection, transaction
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
    PaymentTransaction,
    Product,
    ProductVariant,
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
    ProductDetailSerializer,
    PromotionSerializer,
    StoreDetailSerializer,
    StoreListSerializer,
)
from .translit import normalize_search_text


def _read_version() -> str:
    for candidate in (settings.REPO_ROOT / "VERSION", settings.BASE_DIR / "VERSION"):
        if candidate.is_file():
            return candidate.read_text(encoding="utf-8").strip()
    return "1.22.0"


@api_view(["GET"])
@throttle_classes([])
def health_check(_request):
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
        db_status = "ok"
        http_status = status.HTTP_200_OK
    except Exception:
        db_status = "error"
        http_status = status.HTTP_503_SERVICE_UNAVAILABLE
    return Response(
        {
            "status": "ok" if db_status == "ok" else "degraded",
            "version": _read_version(),
            "database": db_status,
        },
        status=http_status,
    )


class FloorListView(generics.ListAPIView):
    serializer_class = FloorSerializer

    def get_queryset(self):
        return (
            Floor.objects.filter(is_active=True)
            .annotate(store_count=Count("stores", filter=Q(stores__is_active=True)))
            .order_by("number")
        )


class CategoryListView(generics.ListAPIView):
    serializer_class = CategorySerializer

    def get_queryset(self):
        return Category.objects.annotate(
            store_count=Count("stores", filter=Q(stores__is_active=True))
        ).order_by("order", "name_uz")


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


class PopularStoreListView(generics.ListAPIView):
    """Per-category Top-N showcase backed by rolling-window analytics + daily fairness rotation.

    Slot 1 per category: highest engagement over the last `days` days (default 14).
    Slot 2..N per category: deterministic daily rotation among remaining stores to prevent
    the cold-start / Matthew effect when a mall scales to 50-200+ tenants.
    Results are interleaved round-robin across categories so adjacent carousel cards stay diverse.
    """

    serializer_class = StoreListSerializer

    @staticmethod
    def _daily_rank(date_iso: str, store_id: int) -> str:
        return hashlib.sha256(f"{date_iso}:{store_id}".encode("utf-8")).hexdigest()

    def get_queryset(self):
        now = timezone.now()
        try:
            per_category = int(self.request.query_params.get("per_category", "2"))
        except ValueError:
            per_category = 2
        per_category = max(1, min(per_category, 5))

        try:
            days = int(self.request.query_params.get("days", "14"))
        except ValueError:
            days = 14
        days = max(1, min(days, 90))

        since = now - timedelta(days=days)
        today_iso = timezone.localdate().isoformat()

        active_promo_filter = Q(
            promotions__is_active=True,
            promotions__starts_at__lte=now,
            promotions__ends_at__gte=now,
        )
        recent_analytics_filter = Q(
            analytics_events__created_at__gte=since,
            analytics_events__event_type__in=("store_view", "contact_click", "promo_view"),
        )

        stores = list(
            Store.objects.filter(is_active=True, floor__is_active=True)
            .select_related("category", "floor")
            .annotate(
                active_promo_count=Count("promotions", filter=active_promo_filter, distinct=True),
                recent_score=Count("analytics_events", filter=recent_analytics_filter, distinct=True),
            )
            .order_by("category__order", "category__id", "id")
        )

        by_category: dict[int, list[Store]] = defaultdict(list)
        category_order: list[int] = []
        for s in stores:
            if s.category_id not in by_category:
                category_order.append(s.category_id)
            by_category[s.category_id].append(s)

        picked_per_cat: list[list[Store]] = []
        for cat_id in category_order:
            group = by_category[cat_id]
            if not group:
                continue
            # Slot 1: genuine popularity winner in the rolling window (tie-break: active promo, daily hash)
            winner = min(
                group,
                key=lambda s: (
                    -s.recent_score,
                    -s.active_promo_count,
                    self._daily_rank(today_iso, s.id),
                ),
            )
            chosen = [winner]
            if per_category > 1 and len(group) > 1:
                remaining = [s for s in group if s.id != winner.id]
                # Slot 2..N: deterministic daily rotation so every tenant gets fair visibility
                remaining.sort(key=lambda s: self._daily_rank(today_iso, s.id))
                chosen.extend(remaining[: per_category - 1])
            picked_per_cat.append(chosen)

        # Interleave round-robin: [cat1_slot1, cat2_slot1, ..., cat1_slot2, cat2_slot2, ...]
        interleaved: list[Store] = []
        for slot_idx in range(per_category):
            for cat_picks in picked_per_cat:
                if slot_idx < len(cat_picks):
                    interleaved.append(cat_picks[slot_idx])
        return interleaved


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
            .prefetch_related("images", "variants")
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


class ProductDetailView(generics.RetrieveAPIView):
    serializer_class = ProductDetailSerializer

    def get_queryset(self):
        return (
            Product.objects.filter(
                is_active=True,
                store__is_active=True,
                store__floor__is_active=True,
            )
            .select_related("store", "store__floor", "store__category")
            .prefetch_related("images", "variants")
        )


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
    """Public guest checkout: locks inventory with select_for_update(), validates live prices/variants, and auto-splits by store."""

    throttle_classes = [OrderRateThrottle]

    @transaction.atomic
    def post(self, request):
        serializer = OrderCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        # Consolidate duplicate (product_id, variant_id) entries
        qty_map: dict[tuple[int, int | None], int] = defaultdict(int)
        for item in data["items"]:
            key = (item["product_id"], item.get("variant_id"))
            qty_map[key] += item["quantity"]

        product_ids = {pid for pid, _ in qty_map.keys()}
        products_by_id = {
            p.id: p
            for p in Product.objects.select_for_update()
            .filter(id__in=product_ids, is_active=True, store__is_active=True)
            .select_related("store", "store__floor", "store__category")
        }
        if len(products_by_id) != len(product_ids):
            return Response(
                {"detail": "One or more selected products are unavailable."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        variant_ids = {vid for _, vid in qty_map.keys() if vid is not None}
        variants_by_id = (
            {
                v.id: v
                for v in ProductVariant.objects.select_for_update().filter(
                    id__in=variant_ids, product_id__in=product_ids
                )
            }
            if variant_ids
            else {}
        )

        # Validate inventory & build normalized line items grouped by store
        lines_by_store: dict[int, list[tuple[Product, ProductVariant | None, int, int]]] = defaultdict(list)
        for (pid, vid), qty in qty_map.items():
            product = products_by_id[pid]
            if vid is not None:
                variant = variants_by_id.get(vid)
                if not variant or variant.product_id != pid:
                    return Response(
                        {"detail": "Selected variant does not belong to this product."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if variant.stock_qty < qty:
                    return Response(
                        {"detail": f"Insufficient stock for {product.name_uz} ({variant.label_uz})."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                variant.stock_qty -= qty
                variant.save(update_fields=["stock_qty"])
                unit_price = variant.price_uzs
            else:
                if not product.in_stock or product.stock_qty < qty:
                    return Response(
                        {"detail": f"Insufficient stock for {product.name_uz}."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                product.stock_qty -= qty
                product.in_stock = product.stock_qty > 0
                product.save(update_fields=["stock_qty", "in_stock"])
                variant = None
                unit_price = product.price_uzs

            lines_by_store[product.store_id].append((product, variant, qty, unit_price))

        now = timezone.now()
        is_delivery = data["fulfillment_type"] == Order.FulfillmentType.DELIVERY
        is_online_demo = data["payment_method"] in (
            Order.PaymentMethod.CLICK_DEMO,
            Order.PaymentMethod.PAYME_DEMO,
        )
        created_orders: list[Order] = []

        for store_lines in lines_by_store.values():
            store = store_lines[0][0].store
            subtotal = sum(unit_price * qty for _, _, qty, unit_price in store_lines)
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
                # Online demo orders start UNPAID until confirmed on /pay/[code]
                payment_status=Order.PaymentStatus.UNPAID,
                subtotal_uzs=subtotal,
                delivery_fee_uzs=delivery_fee,
                total_uzs=subtotal + delivery_fee,
                status=Order.Status.NEW,
                expires_at=(now + timedelta(hours=24)) if not is_delivery else None,
            )
            for product, variant, qty, unit_price in store_lines:
                OrderItem.objects.create(
                    order=order,
                    product=product,
                    variant=variant,
                    product_name_uz=product.name_uz,
                    product_name_ru=product.name_ru,
                    variant_label_uz=variant.label_uz if variant else "",
                    variant_label_ru=variant.label_ru if variant else "",
                    unit_price_uzs=unit_price,
                    quantity=qty,
                )
            if is_online_demo:
                PaymentTransaction.objects.create(
                    order=order,
                    provider=data["payment_method"],
                    status=PaymentTransaction.Status.PENDING,
                    amount_uzs=order.total_uzs,
                    external_id=f"DEMO-{order.code}",
                )
            created_orders.append(order)

        out = OrderSerializer(created_orders, many=True).data
        return Response({"orders": out}, status=status.HTTP_201_CREATED)


class DemoPaymentActionView(APIView):
    """Sandbox Click/Payme payment gateway action (confirm | fail | cancel)."""

    throttle_classes = [OrderRateThrottle]

    @transaction.atomic
    def post(self, request):
        raw_code = str(request.data.get("code", "")).strip().lstrip("#").upper()
        action = str(request.data.get("action", "")).strip().lower()
        if not raw_code or action not in ("confirm", "fail", "cancel"):
            return Response(
                {"detail": "Valid code and action (confirm|fail|cancel) are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        order = (
            Order.objects.select_for_update()
            .filter(code__iexact=raw_code)
            .select_related("store", "store__floor", "store__category")
            .prefetch_related("items")
            .first()
        )
        if not order:
            return Response({"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND)

        if order.status in (Order.Status.CANCELLED, Order.Status.EXPIRED):
            return Response(
                {"detail": "Cannot modify payment for a cancelled or expired order."},
                status=status.HTTP_409_CONFLICT,
            )

        if order.payment_status in (
            Order.PaymentStatus.PAID_DEMO,
            Order.PaymentStatus.REFUNDED_DEMO,
        ) and action in ("fail", "cancel"):
            return Response(
                {"detail": "Cannot fail or cancel a settled payment."},
                status=status.HTTP_409_CONFLICT,
            )

        tx = PaymentTransaction.objects.filter(order=order).order_by("-id").first()
        if not tx:
            provider = (
                order.payment_method
                if order.payment_method in ("click_demo", "payme_demo")
                else "click_demo"
            )
            tx = PaymentTransaction.objects.create(
                order=order,
                provider=provider,
                status=PaymentTransaction.Status.PENDING,
                amount_uzs=order.total_uzs,
                external_id=f"DEMO-{order.code}",
            )

        if action == "confirm":
            tx.status = PaymentTransaction.Status.PAID_DEMO
            tx.save(update_fields=["status", "updated_at"])
            order.payment_status = Order.PaymentStatus.PAID_DEMO
            order.save(update_fields=["payment_status", "updated_at"])
        elif action == "fail":
            tx.status = PaymentTransaction.Status.FAILED
            tx.save(update_fields=["status", "updated_at"])
        else:
            tx.status = PaymentTransaction.Status.CANCELLED
            tx.save(update_fields=["status", "updated_at"])

        return Response(
            {
                "order": OrderSerializer(order).data,
                "transaction": {
                    "provider": tx.provider,
                    "status": tx.status,
                    "amount_uzs": tx.amount_uzs,
                    "external_id": tx.external_id,
                },
            }
        )


class OrderTrackView(APIView):
    """Public order lookup by code (e.g. ORD-1001)."""

    throttle_classes = [OrderRateThrottle]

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

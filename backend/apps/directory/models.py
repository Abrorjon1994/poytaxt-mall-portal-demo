import secrets

from django.db import models
from django.utils import timezone

from .translit import normalize_search_text


class Floor(models.Model):
    number = models.PositiveSmallIntegerField(unique=True)
    name_uz = models.CharField(max_length=80)
    name_ru = models.CharField(max_length=80)
    svg_map_key = models.CharField(max_length=64, blank=True, default="")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["number"]

    def __str__(self) -> str:
        return f"{self.number} — {self.name_uz}"


class Category(models.Model):
    slug = models.SlugField(max_length=64, unique=True)
    name_uz = models.CharField(max_length=100)
    name_ru = models.CharField(max_length=100)
    icon = models.CharField(max_length=40, blank=True, default="shopping-bag")
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["order", "name_uz"]
        verbose_name_plural = "Categories"

    def __str__(self) -> str:
        return self.name_uz


class Store(models.Model):
    slug = models.SlugField(max_length=100, unique=True)
    name = models.CharField(max_length=120)
    category = models.ForeignKey(
        Category, on_delete=models.PROTECT, related_name="stores"
    )
    floor = models.ForeignKey(Floor, on_delete=models.PROTECT, related_name="stores")
    zone_id = models.CharField(
        max_length=24,
        db_index=True,
        help_text="SVG map zone identifier, e.g. A-01",
    )
    description_uz = models.TextField(blank=True, default="")
    description_ru = models.TextField(blank=True, default="")
    working_hours = models.CharField(max_length=60, default="08:00–00:00")
    phone = models.CharField(max_length=32, blank=True, default="")
    telegram_handle = models.CharField(max_length=64, blank=True, default="")
    logo_url = models.URLField(blank=True, default="")
    cover_url = models.URLField(blank=True, default="")
    keywords = models.TextField(
        blank=True,
        default="",
        help_text="Comma-separated Uzbek/Russian search keywords",
    )
    search_text = models.TextField(blank=True, default="", editable=False)
    is_active = models.BooleanField(default=True)
    deactivation_reason = models.CharField(max_length=200, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        unique_together = [("floor", "zone_id")]

    def build_search_text(self) -> str:
        parts = [
            self.name,
            self.zone_id,
            self.category.name_uz if self.category_id else "",
            self.category.name_ru if self.category_id else "",
            self.description_uz,
            self.description_ru,
            self.keywords,
        ]
        return normalize_search_text(" ".join(p for p in parts if p))

    def save(self, *args, **kwargs):
        self.search_text = self.build_search_text()
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"{self.name} ({self.zone_id})"


class PromotionQuerySet(models.QuerySet):
    def active_now(self):
        now = timezone.now()
        return self.filter(
            is_active=True,
            store__is_active=True,
            starts_at__lte=now,
            ends_at__gte=now,
        )


class Promotion(models.Model):
    store = models.ForeignKey(
        Store, on_delete=models.CASCADE, related_name="promotions"
    )
    title_uz = models.CharField(max_length=160)
    title_ru = models.CharField(max_length=160)
    description_uz = models.TextField(blank=True, default="")
    description_ru = models.TextField(blank=True, default="")
    discount_label = models.CharField(
        max_length=40, blank=True, default="", help_text="e.g. -20%, 1+1"
    )
    banner_url = models.URLField(blank=True, default="")
    starts_at = models.DateTimeField(default=timezone.now)
    ends_at = models.DateTimeField()
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    objects = PromotionQuerySet.as_manager()

    class Meta:
        ordering = ["ends_at", "-created_at"]

    @property
    def is_currently_active(self) -> bool:
        now = timezone.now()
        return self.is_active and self.starts_at <= now <= self.ends_at

    def __str__(self) -> str:
        return f"{self.store.name}: {self.title_uz}"


class Product(models.Model):
    store = models.ForeignKey(
        Store, on_delete=models.CASCADE, related_name="products"
    )
    name_uz = models.CharField(max_length=140)
    name_ru = models.CharField(max_length=140)
    description_uz = models.TextField(blank=True, default="")
    description_ru = models.TextField(blank=True, default="")
    price_uzs = models.PositiveIntegerField(help_text="Price in UZS")
    stock_qty = models.PositiveIntegerField(default=10, help_text="Available inventory count")
    in_stock = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "name_uz"]

    def __str__(self) -> str:
        return f"{self.store.name} — {self.name_uz} ({self.price_uzs} UZS)"


class ProductVariant(models.Model):
    product = models.ForeignKey(
        Product, on_delete=models.CASCADE, related_name="variants"
    )
    label_uz = models.CharField(max_length=60, help_text="e.g. Small (250ml), 41, M, 50ml")
    label_ru = models.CharField(max_length=60)
    price_uzs = models.PositiveIntegerField(help_text="Price in UZS for this variant")
    stock_qty = models.PositiveIntegerField(default=5)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self) -> str:
        return f"{self.product.name_uz} — {self.label_uz} ({self.price_uzs} UZS)"


class ProductImage(models.Model):
    product = models.ForeignKey(
        Product, on_delete=models.CASCADE, related_name="images"
    )
    image_url = models.CharField(max_length=300)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self) -> str:
        return f"{self.product.name_uz} #{self.order + 1}"


class Event(models.Model):
    class EventType(models.TextChoices):
        HOLIDAY = "holiday", "Holiday"
        MUSIC = "music", "Music"
        KIDS = "kids", "Kids"
        FASHION = "fashion", "Fashion"
        MARKET = "market", "Market"

    title_uz = models.CharField(max_length=160)
    title_ru = models.CharField(max_length=160)
    description_uz = models.TextField(blank=True, default="")
    description_ru = models.TextField(blank=True, default="")
    location_uz = models.CharField(max_length=120, default="Markaziy atrium")
    location_ru = models.CharField(max_length=120, default="Центральный атриум")
    event_type = models.CharField(
        max_length=24, choices=EventType.choices, default=EventType.HOLIDAY
    )
    image_url = models.CharField(max_length=300, blank=True, default="")
    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField()
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["starts_at", "id"]

    def __str__(self) -> str:
        return f"{self.title_uz} ({self.starts_at:%Y-%m-%d})"


class Feedback(models.Model):
    class Topic(models.TextChoices):
        SUGGESTION = "suggestion", "Suggestion"
        COMPLAINT = "complaint", "Complaint"
        PARTNERSHIP = "partnership", "Partnership"
        OTHER = "other", "Other"

    class Status(models.TextChoices):
        NEW = "new", "New"
        REVIEWED = "reviewed", "Reviewed"

    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=40, blank=True, default="")
    topic = models.CharField(
        max_length=24, choices=Topic.choices, default=Topic.SUGGESTION
    )
    message = models.TextField()
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.NEW
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.name} — {self.topic} ({self.status})"


def generate_order_code() -> str:
    """Collision-safe random order code (never duplicates after deletions)."""
    for _ in range(20):
        candidate = f"ORD-{10000 + secrets.randbelow(90000)}"
        if not Order.objects.filter(code=candidate).exists():
            return candidate
    return f"ORD-{secrets.token_hex(3).upper()}"


class Order(models.Model):
    class FulfillmentType(models.TextChoices):
        PICKUP = "pickup", "Pickup"
        DELIVERY = "delivery", "Delivery"

    class PaymentMethod(models.TextChoices):
        ON_PICKUP = "on_pickup", "On pickup"
        CLICK_DEMO = "click_demo", "Click (Demo)"
        PAYME_DEMO = "payme_demo", "Payme (Demo)"

    class PaymentStatus(models.TextChoices):
        UNPAID = "unpaid", "Unpaid"
        PAID_DEMO = "paid_demo", "Paid (Demo)"
        REFUNDED_DEMO = "refunded_demo", "Refunded (Demo)"

    class Status(models.TextChoices):
        NEW = "new", "New"
        CONFIRMED = "confirmed", "Confirmed"
        READY = "ready", "Ready"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"
        REFUNDED = "refunded", "Refunded"
        EXPIRED = "expired", "Expired"

    code = models.CharField(max_length=24, unique=True, db_index=True)
    store = models.ForeignKey(Store, on_delete=models.CASCADE, related_name="orders")
    customer_name = models.CharField(max_length=120)
    customer_phone = models.CharField(max_length=40)
    fulfillment_type = models.CharField(
        max_length=16, choices=FulfillmentType.choices, default=FulfillmentType.PICKUP
    )
    delivery_address = models.CharField(max_length=260, blank=True, default="")
    note = models.CharField(max_length=300, blank=True, default="")
    payment_method = models.CharField(
        max_length=20, choices=PaymentMethod.choices, default=PaymentMethod.ON_PICKUP
    )
    payment_status = models.CharField(
        max_length=20, choices=PaymentStatus.choices, default=PaymentStatus.UNPAID
    )
    subtotal_uzs = models.PositiveIntegerField(default=0)
    delivery_fee_uzs = models.PositiveIntegerField(default=0)
    total_uzs = models.PositiveIntegerField(default=0)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.NEW)
    reject_reason = models.CharField(max_length=200, blank=True, default="")
    expires_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.code} — {self.store.name} ({self.status})"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(
        Product, on_delete=models.SET_NULL, null=True, blank=True, related_name="order_items"
    )
    variant = models.ForeignKey(
        ProductVariant, on_delete=models.SET_NULL, null=True, blank=True, related_name="order_items"
    )
    product_name_uz = models.CharField(max_length=140)
    product_name_ru = models.CharField(max_length=140)
    variant_label_uz = models.CharField(max_length=60, blank=True, default="")
    variant_label_ru = models.CharField(max_length=60, blank=True, default="")
    unit_price_uzs = models.PositiveIntegerField()
    quantity = models.PositiveSmallIntegerField(default=1)

    class Meta:
        ordering = ["id"]

    @property
    def line_total_uzs(self) -> int:
        return self.unit_price_uzs * self.quantity

    def __str__(self) -> str:
        suffix = f" ({self.variant_label_uz})" if self.variant_label_uz else ""
        return f"{self.product_name_uz}{suffix} × {self.quantity}"


class PaymentTransaction(models.Model):
    class Provider(models.TextChoices):
        CLICK_DEMO = "click_demo", "Click (Demo)"
        PAYME_DEMO = "payme_demo", "Payme (Demo)"

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        PAID_DEMO = "paid_demo", "Paid (Demo)"
        FAILED = "failed", "Failed"
        CANCELLED = "cancelled", "Cancelled"
        REFUNDED = "refunded", "Refunded"

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="transactions")
    provider = models.CharField(max_length=24, choices=Provider.choices)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    amount_uzs = models.PositiveIntegerField()
    external_id = models.CharField(max_length=64, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.order.code} — {self.provider} ({self.status})"

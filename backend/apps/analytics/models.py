from django.db import models

from apps.directory.models import Store


class AnalyticsEvent(models.Model):
    class EventType(models.TextChoices):
        SEARCH = "search", "Search"
        STORE_VIEW = "store_view", "Store view"
        CONTACT_CLICK = "contact_click", "Contact click"
        PROMO_VIEW = "promo_view", "Promo view"

    class Source(models.TextChoices):
        WEB = "web", "Web"
        BOT = "bot", "Telegram Bot"

    event_type = models.CharField(
        max_length=24, choices=EventType.choices, db_index=True
    )
    store = models.ForeignKey(
        Store,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="analytics_events",
    )
    query_text = models.CharField(max_length=120, blank=True, default="")
    source = models.CharField(
        max_length=16, choices=Source.choices, default=Source.WEB
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        target = self.store.name if self.store_id else (self.query_text or "-")
        return f"[{self.source}] {self.event_type}: {target}"

from rest_framework import serializers

from apps.directory.models import Store

from .models import AnalyticsEvent


class AnalyticsEventCreateSerializer(serializers.ModelSerializer):
    store_slug = serializers.SlugField(
        required=False, allow_blank=True, write_only=True
    )

    class Meta:
        model = AnalyticsEvent
        fields = ["id", "event_type", "store_slug", "query_text", "source", "created_at"]
        read_only_fields = ["id", "created_at"]

    def validate_query_text(self, value: str) -> str:
        return value.strip()[:120]

    def create(self, validated_data):
        store_slug = validated_data.pop("store_slug", "").strip()
        store = None
        if store_slug:
            store = Store.objects.filter(slug=store_slug, is_active=True).first()
        return AnalyticsEvent.objects.create(store=store, **validated_data)

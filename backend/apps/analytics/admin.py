from django.contrib import admin

from .models import AnalyticsEvent


@admin.register(AnalyticsEvent)
class AnalyticsEventAdmin(admin.ModelAdmin):
    list_display = ("created_at", "event_type", "source", "store", "query_text")
    list_filter = ("event_type", "source")
    search_fields = ("query_text", "store__name")
    readonly_fields = ("event_type", "source", "store", "query_text", "created_at")

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False

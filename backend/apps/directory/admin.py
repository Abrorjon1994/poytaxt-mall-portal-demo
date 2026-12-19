from django.contrib import admin

from .models import Category, Floor, Promotion, Store


@admin.register(Floor)
class FloorAdmin(admin.ModelAdmin):
    list_display = ("number", "name_uz", "name_ru", "svg_map_key", "is_active")
    list_filter = ("is_active",)


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name_uz", "name_ru", "slug", "order")
    prepopulated_fields = {"slug": ("name_uz",)}
    ordering = ("order", "name_uz")


@admin.register(Store)
class StoreAdmin(admin.ModelAdmin):
    list_display = ("name", "zone_id", "floor", "category", "working_hours", "is_active")
    list_filter = ("floor", "category", "is_active")
    search_fields = ("name", "zone_id", "search_text")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Promotion)
class PromotionAdmin(admin.ModelAdmin):
    list_display = ("title_uz", "store", "discount_label", "starts_at", "ends_at", "is_active")
    list_filter = ("is_active", "store__floor")
    search_fields = ("title_uz", "title_ru", "store__name")

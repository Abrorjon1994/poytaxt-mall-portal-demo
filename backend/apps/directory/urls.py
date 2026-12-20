from django.urls import path

from .views import (
    CategoryListView,
    FloorListView,
    ProductListView,
    PromotionListView,
    StoreDetailView,
    StoreListView,
)

urlpatterns = [
    path("floors/", FloorListView.as_view(), name="floor-list"),
    path("categories/", CategoryListView.as_view(), name="category-list"),
    path("stores/", StoreListView.as_view(), name="store-list"),
    path("stores/<slug:slug>/", StoreDetailView.as_view(), name="store-detail"),
    path("promos/", PromotionListView.as_view(), name="promo-list"),
    path("products/", ProductListView.as_view(), name="product-list"),
]

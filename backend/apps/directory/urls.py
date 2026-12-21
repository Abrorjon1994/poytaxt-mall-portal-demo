from django.urls import path

from .views import (
    CategoryListView,
    EventListView,
    FeedbackCreateView,
    FloorListView,
    OrderCreateView,
    OrderTrackView,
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
    path("events/", EventListView.as_view(), name="event-list"),
    path("feedback/", FeedbackCreateView.as_view(), name="feedback-create"),
    path("orders/", OrderCreateView.as_view(), name="order-create"),
    path("orders/track/", OrderTrackView.as_view(), name="order-track"),
]

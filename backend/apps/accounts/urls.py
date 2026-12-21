from django.urls import path

from .views import (
    ChangePasswordView,
    LoginView,
    LogoutView,
    MeView,
    PanelAuditLogListView,
    PanelModerationListView,
    PanelModerationReviewView,
    PanelOrderListView,
    PanelOrderStatusView,
    PanelOverviewView,
    PanelPromoDetailView,
    PanelPromoListCreateView,
    PanelStoreDetailView,
    PanelStoreListCreateView,
    PanelUserDetailView,
    PanelUserListView,
    ProductImageUploadView,
    ProfileUpdateView,
    TenantMyStoreView,
    TenantProductStockToggleView,
    TenantRequestListCreateView,
    TenantRequestMarkSeenView,
)

auth_urlpatterns = [
    path("login/", LoginView.as_view(), name="auth-login"),
    path("me/", MeView.as_view(), name="auth-me"),
    path("logout/", LogoutView.as_view(), name="auth-logout"),
    path("profile/", ProfileUpdateView.as_view(), name="auth-profile"),
    path("change-password/", ChangePasswordView.as_view(), name="auth-change-password"),
]

panel_urlpatterns = [
    path("overview/", PanelOverviewView.as_view(), name="panel-overview"),
    path("uploads/product-image/", ProductImageUploadView.as_view(), name="panel-upload-product-image"),
    path("stores/", PanelStoreListCreateView.as_view(), name="panel-store-list"),
    path("stores/<int:pk>/", PanelStoreDetailView.as_view(), name="panel-store-detail"),
    path("promos/", PanelPromoListCreateView.as_view(), name="panel-promo-list"),
    path("promos/<int:pk>/", PanelPromoDetailView.as_view(), name="panel-promo-detail"),
    path("moderation/", PanelModerationListView.as_view(), name="panel-moderation-list"),
    path(
        "moderation/<int:pk>/review/",
        PanelModerationReviewView.as_view(),
        name="panel-moderation-review",
    ),
    path("audit/", PanelAuditLogListView.as_view(), name="panel-audit-list"),
    path("users/", PanelUserListView.as_view(), name="panel-user-list"),
    path("users/<int:pk>/", PanelUserDetailView.as_view(), name="panel-user-detail"),
    path("tenant/store/", TenantMyStoreView.as_view(), name="panel-tenant-store"),
    path("tenant/requests/", TenantRequestListCreateView.as_view(), name="panel-tenant-requests"),
    path(
        "tenant/requests/<int:pk>/mark-seen/",
        TenantRequestMarkSeenView.as_view(),
        name="panel-tenant-request-seen",
    ),
    path(
        "tenant/products/<int:pk>/",
        TenantProductStockToggleView.as_view(),
        name="panel-tenant-product-stock",
    ),
    path("orders/", PanelOrderListView.as_view(), name="panel-order-list"),
    path("orders/<int:pk>/status/", PanelOrderStatusView.as_view(), name="panel-order-status"),
]

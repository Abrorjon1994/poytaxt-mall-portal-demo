from django.contrib import admin
from django.urls import include, path

from apps.accounts.urls import auth_urlpatterns, panel_urlpatterns
from apps.directory.views import health_check

admin.site.site_header = "Poytaxt Savdo Majmuasi — Admin"
admin.site.site_title = "Poytaxt Admin"
admin.site.index_title = "Boshqaruv paneli"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health_check, name="api-health"),
    path("api/auth/", include(auth_urlpatterns)),
    path("api/panel/", include(panel_urlpatterns)),
    path("api/analytics/", include("apps.analytics.urls")),
    path("api/", include("apps.directory.urls")),
]

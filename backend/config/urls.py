from django.contrib import admin
from django.urls import include, path

from apps.directory.views import health_check

admin.site.site_header = "Poytaxt Savdo Majmuasi — Admin"
admin.site.site_title = "Poytaxt Admin"
admin.site.index_title = "Boshqaruv paneli"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health_check, name="api-health"),
    path("api/analytics/", include("apps.analytics.urls")),
    path("api/", include("apps.directory.urls")),
]

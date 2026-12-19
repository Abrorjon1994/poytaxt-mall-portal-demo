from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

from apps.accounts.urls import auth_urlpatterns, panel_urlpatterns
from apps.directory.views import health_check

admin.site.site_header = "Poytaxt Dev Console"
admin.site.site_title = "Poytaxt Dev Console"
admin.site.index_title = "Technical Back-office"

urlpatterns = [
    path("dev-console/", admin.site.urls),
    path("api/health/", health_check, name="api-health"),
    path("api/auth/", include(auth_urlpatterns)),
    path("api/panel/", include(panel_urlpatterns)),
    path("api/analytics/", include("apps.analytics.urls")),
    path("api/", include("apps.directory.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

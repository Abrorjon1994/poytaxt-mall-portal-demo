from django.urls import path

from .views import (
    AnalyticsEventCreateView,
    AnalyticsExportCsvView,
    AnalyticsSummaryView,
)

urlpatterns = [
    path("events/", AnalyticsEventCreateView.as_view(), name="analytics-event-create"),
    path("summary/", AnalyticsSummaryView.as_view(), name="analytics-summary"),
    path("export/", AnalyticsExportCsvView.as_view(), name="analytics-export"),
]

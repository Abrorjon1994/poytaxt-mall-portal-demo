import csv
from datetime import timedelta

from django.db.models import Count
from django.db.models.functions import TruncDate
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAnalystOrAdmin

from .models import AnalyticsEvent
from .serializers import AnalyticsEventCreateSerializer


def _parse_days(raw: str | None) -> int:
    try:
        val = int(raw or 7)
    except ValueError:
        return 7
    return max(1, min(90, val))


class AnalyticsEventCreateView(generics.CreateAPIView):
    queryset = AnalyticsEvent.objects.all()
    serializer_class = AnalyticsEventCreateSerializer
    permission_classes = [permissions.AllowAny]


class AnalyticsSummaryView(APIView):
    permission_classes = [IsAnalystOrAdmin]

    def get(self, request):
        days = _parse_days(request.query_params.get("days"))
        since = timezone.now() - timedelta(days=days)
        qs = AnalyticsEvent.objects.filter(created_at__gte=since)

        by_type = dict(qs.values_list("event_type").annotate(total=Count("id")))
        by_source = dict(qs.values_list("source").annotate(total=Count("id")))

        top_queries = list(
            qs.filter(event_type=AnalyticsEvent.EventType.SEARCH)
            .exclude(query_text="")
            .values("query_text")
            .annotate(total=Count("id"))
            .order_by("-total")[:10]
        )
        top_stores = list(
            qs.filter(
                event_type=AnalyticsEvent.EventType.STORE_VIEW,
                store__isnull=False,
            )
            .values("store__slug", "store__name")
            .annotate(total=Count("id"))
            .order_by("-total")[:10]
        )
        daily_raw = (
            qs.annotate(day=TruncDate("created_at"))
            .values("day")
            .annotate(total=Count("id"))
            .order_by("day")
        )
        daily_counts = [
            {"day": str(row["day"]), "total": row["total"]}
            for row in daily_raw
            if row["day"]
        ]

        return Response(
            {
                "days": days,
                "total_events": qs.count(),
                "by_type": by_type,
                "by_source": by_source,
                "top_queries": top_queries,
                "top_stores": top_stores,
                "daily_counts": daily_counts,
            }
        )


class AnalyticsExportCsvView(APIView):
    permission_classes = [IsAnalystOrAdmin]

    def get(self, request):
        days = _parse_days(request.query_params.get("days"))
        since = timezone.now() - timedelta(days=days)
        qs = (
            AnalyticsEvent.objects.filter(created_at__gte=since)
            .select_related("store")
            .order_by("-created_at")[:2000]
        )

        response = HttpResponse(content_type="text/csv; charset=utf-8")
        response["Content-Disposition"] = f'attachment; filename="poytaxt-analytics-{days}d.csv"'
        writer = csv.writer(response)
        writer.writerow(["created_at", "event_type", "source", "store", "query_text"])
        for ev in qs:
            writer.writerow([
                ev.created_at.isoformat(),
                ev.event_type,
                ev.source,
                ev.store.name if ev.store_id else "",
                ev.query_text,
            ])
        return response

from django.db.models import Count
from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import AnalyticsEvent
from .serializers import AnalyticsEventCreateSerializer


class AnalyticsEventCreateView(generics.CreateAPIView):
    queryset = AnalyticsEvent.objects.all()
    serializer_class = AnalyticsEventCreateSerializer
    permission_classes = [permissions.AllowAny]


class AnalyticsSummaryView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, _request):
        by_type = dict(
            AnalyticsEvent.objects.values_list("event_type")
            .annotate(total=Count("id"))
        )
        top_queries = list(
            AnalyticsEvent.objects.filter(event_type=AnalyticsEvent.EventType.SEARCH)
            .exclude(query_text="")
            .values("query_text")
            .annotate(total=Count("id"))
            .order_by("-total")[:10]
        )
        top_stores = list(
            AnalyticsEvent.objects.filter(
                event_type=AnalyticsEvent.EventType.STORE_VIEW,
                store__isnull=False,
            )
            .values("store__slug", "store__name")
            .annotate(total=Count("id"))
            .order_by("-total")[:10]
        )
        return Response(
            {
                "total_events": AnalyticsEvent.objects.count(),
                "by_type": by_type,
                "top_queries": top_queries,
                "top_stores": top_stores,
            }
        )

from django.conf import settings
from django.db import models
from django.utils import timezone

from apps.directory.models import Store


class ModerationRequest(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"

    store = models.ForeignKey(
        Store, on_delete=models.CASCADE, related_name="moderation_requests"
    )
    submitted_by_tg_id = models.CharField(max_length=64, blank=True, default="")
    payload_json = models.JSONField(default=dict)
    status = models.CharField(
        max_length=16, choices=Status.choices, default=Status.PENDING, db_index=True
    )
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="reviewed_requests",
    )
    review_note = models.TextField(blank=True, default="")
    seen_by_tenant = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def mark_reviewed(self, *, status: str, reviewer=None, note: str = "") -> "AuditLog":
        self.status = status
        self.reviewed_by = reviewer
        self.review_note = note
        self.seen_by_tenant = False
        self.reviewed_at = timezone.now()
        self.save(
            update_fields=[
                "status",
                "reviewed_by",
                "review_note",
                "seen_by_tenant",
                "reviewed_at",
            ]
        )
        return AuditLog.objects.create(
            actor=reviewer,
            action=f"moderation_{status}",
            target_model="Store",
            target_id=str(self.store_id),
            changes_json={"request_id": self.id, "payload": self.payload_json, "note": note},
        )

    def __str__(self) -> str:
        return f"[{self.status}] {self.store.name} (#{self.id})"


class AuditLog(models.Model):
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="audit_logs",
    )
    action = models.CharField(max_length=64, db_index=True)
    target_model = models.CharField(max_length=64)
    target_id = models.CharField(max_length=64)
    changes_json = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.action} {self.target_model}:{self.target_id}"

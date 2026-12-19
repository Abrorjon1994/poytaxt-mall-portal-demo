from django.contrib import admin
from unfold.admin import ModelAdmin

from .models import AuditLog, ModerationRequest


@admin.register(ModerationRequest)
class ModerationRequestAdmin(ModelAdmin):
    list_display = ("id", "store", "status", "submitted_by_tg_id", "reviewed_by", "created_at")
    list_filter = ("status",)
    readonly_fields = ("created_at", "reviewed_at")
    actions = ("approve_selected", "reject_selected")

    @admin.action(description="Approve selected moderation requests")
    def approve_selected(self, request, queryset):
        for obj in queryset.filter(status=ModerationRequest.Status.PENDING):
            obj.mark_reviewed(status=ModerationRequest.Status.APPROVED, reviewer=request.user)

    @admin.action(description="Reject selected moderation requests")
    def reject_selected(self, request, queryset):
        for obj in queryset.filter(status=ModerationRequest.Status.PENDING):
            obj.mark_reviewed(status=ModerationRequest.Status.REJECTED, reviewer=request.user)


@admin.register(AuditLog)
class AuditLogAdmin(ModelAdmin):
    list_display = ("created_at", "actor", "action", "target_model", "target_id")
    list_filter = ("action", "target_model")
    readonly_fields = ("actor", "action", "target_model", "target_id", "changes_json", "created_at")

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False

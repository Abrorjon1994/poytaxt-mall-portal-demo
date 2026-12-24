from django.conf import settings
from django.db import models

from apps.directory.models import Store


class UserProfile(models.Model):
    class Role(models.TextChoices):
        SUPERADMIN = "superadmin", "Superadmin"
        CONTENT_MANAGER = "content_manager", "Content Manager"
        TENANT = "tenant", "Tenant (Store Owner)"
        ANALYST = "analyst", "Analyst"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="profile",
    )
    role = models.CharField(
        max_length=24, choices=Role.choices, default=Role.TENANT, db_index=True
    )
    store = models.ForeignKey(
        Store,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="tenant_profiles",
        help_text="Assigned store for Tenant role",
    )
    telegram_id = models.BigIntegerField(
        unique=True,
        null=True,
        blank=True,
        help_text="Linked Telegram numeric user ID for role-gated bot menu",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["user__username"]

    def __str__(self) -> str:
        store_part = f" ({self.store.name})" if self.store_id else ""
        return f"{self.user.username} — {self.role}{store_part}"


def get_user_role(user) -> str:
    if not user or not user.is_authenticated:
        return ""
    if user.is_superuser:
        return UserProfile.Role.SUPERADMIN
    profile = getattr(user, "profile", None)
    if profile is not None:
        return profile.role
    return ""


class TelegramLinkToken(models.Model):
    """Short-lived one-time token for verified 1-click Telegram account linking."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="telegram_link_tokens",
    )
    token = models.CharField(max_length=48, unique=True, db_index=True)
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"LinkToken({self.user.username}, used={bool(self.used_at)})"

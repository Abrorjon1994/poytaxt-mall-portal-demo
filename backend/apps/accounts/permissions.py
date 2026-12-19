from rest_framework import permissions

from .models import UserProfile, get_user_role


class HasRolePermission(permissions.BasePermission):
    allowed_roles: tuple[str, ...] = ()

    def has_permission(self, request, view) -> bool:
        if not request.user or not request.user.is_authenticated:
            return False
        return get_user_role(request.user) in self.allowed_roles


class IsSuperAdmin(HasRolePermission):
    allowed_roles = (UserProfile.Role.SUPERADMIN,)


class IsContentManagerOrAdmin(HasRolePermission):
    allowed_roles = (
        UserProfile.Role.SUPERADMIN,
        UserProfile.Role.CONTENT_MANAGER,
    )


class IsAnalystOrAdmin(HasRolePermission):
    allowed_roles = (
        UserProfile.Role.SUPERADMIN,
        UserProfile.Role.ANALYST,
    )


class IsTenant(HasRolePermission):
    allowed_roles = (UserProfile.Role.TENANT,)

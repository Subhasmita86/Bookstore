from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin
from django.contrib.auth.forms import UserChangeForm, UserCreationForm

from apps.accounts.models import Address, User


class BookHeavenUserCreationForm(UserCreationForm):
    class Meta:
        model = User
        fields = ("email", "name")


class BookHeavenUserChangeForm(UserChangeForm):
    class Meta:
        model = User
        fields = ("email", "name", "phone", "avatar")


@admin.register(User)
class UserAdmin(DjangoUserAdmin):
    form = BookHeavenUserChangeForm
    add_form = BookHeavenUserCreationForm
    ordering = ("email",)
    list_display = ("email", "name", "is_staff", "is_active")
    search_fields = ("email", "name")
    fieldsets = (
        (None, {"fields": ("email", "password")}),
        ("Personal info", {"fields": ("name", "phone", "avatar")}),
        (
            "Permissions",
            {"fields": ("is_active", "is_staff", "is_superuser", "groups", "user_permissions")},
        ),
        ("Dates", {"fields": ("last_login", "date_joined")}),
    )
    add_fieldsets = (
        (None, {"classes": ("wide",), "fields": ("email", "name", "password1", "password2")}),
    )
    filter_horizontal = ("groups", "user_permissions")


@admin.register(Address)
class AddressAdmin(admin.ModelAdmin):
    list_display = ("recipient_name", "user", "city", "postal_code", "is_default")
    search_fields = ("recipient_name", "user__email", "postal_code")

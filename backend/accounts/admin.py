from django.contrib import admin
from .models import Address, PasswordResetCode, User, WishlistItem


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ("email", "full_name", "phone", "role", "is_active", "date_joined")
    list_filter = ("role", "is_active")
    search_fields = ("email", "full_name", "phone")


admin.site.register(Address)
admin.site.register(WishlistItem)
admin.site.register(PasswordResetCode)

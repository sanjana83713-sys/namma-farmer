from django.contrib import admin
from .models import Product


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "category", "sku", "price", "original_price", "is_organic", "is_active")
    list_filter = ("category", "is_organic", "is_featured", "is_best_seller", "is_special_offer", "is_active")
    search_fields = ("name", "sku", "description")
    prepopulated_fields = {"slug": ("name",)}

from django.contrib import admin
from .models import Order, OrderItem, OrderStatusHistory


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("order_number", "customer_name", "status", "payment_method", "payment_status", "total_amount", "created_at")
    list_filter = ("status", "payment_method", "payment_status")
    search_fields = ("order_number", "customer_name", "email", "mobile_number")
    inlines = [OrderItemInline]


admin.site.register(OrderStatusHistory)

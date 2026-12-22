from decimal import Decimal
from django.conf import settings
from rest_framework import serializers

from products.serializers import ProductListSerializer

from .models import Cart, CartItem


class CartItemSerializer(serializers.ModelSerializer):
    product = ProductListSerializer(read_only=True)
    product_id = serializers.IntegerField(write_only=True)
    line_total = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = CartItem
        fields = ["id", "product", "product_id", "quantity", "line_total", "added_at"]
        read_only_fields = ["id", "line_total", "added_at"]


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    subtotal = serializers.SerializerMethodField()
    total_items = serializers.IntegerField(read_only=True)
    delivery_charge = serializers.SerializerMethodField()
    free_delivery_threshold = serializers.SerializerMethodField()
    total_amount = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = [
            "id",
            "items",
            "total_items",
            "subtotal",
            "delivery_charge",
            "free_delivery_threshold",
            "total_amount",
            "updated_at",
        ]

    def _compute_subtotal(self, obj):
        return sum((item.product.price * item.quantity for item in obj.items.select_related("product")), Decimal("0.00"))

    def get_subtotal(self, obj):
        return str(self._compute_subtotal(obj).quantize(Decimal("0.01")))

    def get_delivery_charge(self, obj):
        subtotal = self._compute_subtotal(obj)
        if subtotal == 0 or subtotal >= Decimal(str(settings.FREE_DELIVERY_THRESHOLD)):
            return "0.00"
        return str(Decimal(str(settings.STANDARD_DELIVERY_CHARGE)).quantize(Decimal("0.01")))

    def get_free_delivery_threshold(self, obj):
        return str(Decimal(str(settings.FREE_DELIVERY_THRESHOLD)).quantize(Decimal("0.01")))

    def get_total_amount(self, obj):
        subtotal = self._compute_subtotal(obj)
        delivery = Decimal(self.get_delivery_charge(obj))
        return str((subtotal + delivery).quantize(Decimal("0.01")))

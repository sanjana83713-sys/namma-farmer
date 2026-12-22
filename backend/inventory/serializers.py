from rest_framework import serializers
from .models import Inventory, InventoryTransaction


class InventoryTransactionSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source="created_by.full_name", read_only=True, default="System")

    class Meta:
        model = InventoryTransaction
        fields = ["id", "transaction_type", "quantity_change", "note", "created_by_name", "created_at"]


class InventorySerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField(source="product.id", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_sku = serializers.CharField(source="product.sku", read_only=True)
    category_name = serializers.CharField(source="product.category.name", read_only=True)
    product_image = serializers.ImageField(source="product.image", read_only=True)
    available_quantity = serializers.IntegerField(read_only=True)
    is_low_stock = serializers.BooleanField(read_only=True)
    is_out_of_stock = serializers.BooleanField(read_only=True)

    class Meta:
        model = Inventory
        fields = [
            "id",
            "product_id",
            "product_name",
            "product_sku",
            "category_name",
            "product_image",
            "stock_quantity",
            "low_stock_threshold",
            "reserved_quantity",
            "available_quantity",
            "unit_label",
            "is_low_stock",
            "is_out_of_stock",
            "last_restocked_at",
            "updated_at",
        ]

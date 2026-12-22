from rest_framework import serializers
from .models import Category


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Category
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "image",
            "icon_name",
            "display_order",
            "is_active",
            "product_count",
            "created_at",
        ]
        read_only_fields = ["id", "created_at", "product_count"]

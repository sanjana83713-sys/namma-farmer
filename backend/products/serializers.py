from rest_framework import serializers

from categories.serializers import CategorySerializer

from .models import Product


class ProductListSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    discount_percentage = serializers.IntegerField(read_only=True)
    stock_quantity = serializers.IntegerField(read_only=True)
    is_in_stock = serializers.BooleanField(read_only=True)
    low_stock_threshold = serializers.IntegerField(
        source="inventory.low_stock_threshold", read_only=True, default=10
    )

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "slug",
            "sku",
            "category",
            "category_name",
            "category_slug",
            "unit",
            "price",
            "original_price",
            "discount_percentage",
            "image",
            "is_organic",
            "is_featured",
            "is_best_seller",
            "is_special_offer",
            "average_rating",
            "review_count",
            "popularity_score",
            "stock_quantity",
            "is_in_stock",
            "low_stock_threshold",
            "is_active",
        ]


class ProductDetailSerializer(ProductListSerializer):
    category_detail = CategorySerializer(source="category", read_only=True)
    related_products = serializers.SerializerMethodField()

    class Meta(ProductListSerializer.Meta):
        fields = ProductListSerializer.Meta.fields + [
            "description",
            "image_2",
            "origin_farm",
            "nutrition_highlights",
            "storage_tips",
            "category_detail",
            "related_products",
            "created_at",
            "updated_at",
        ]

    def get_related_products(self, obj):
        related = (
            Product.objects.filter(category=obj.category, is_active=True)
            .exclude(pk=obj.pk)
            .select_related("category", "inventory")[:4]
        )
        return ProductListSerializer(related, many=True, context=self.context).data


class ProductWriteSerializer(serializers.ModelSerializer):
    initial_stock = serializers.IntegerField(write_only=True, required=False, min_value=0)
    low_stock_threshold = serializers.IntegerField(write_only=True, required=False, min_value=0)

    class Meta:
        model = Product
        fields = [
            "id",
            "category",
            "name",
            "slug",
            "sku",
            "description",
            "unit",
            "price",
            "original_price",
            "image",
            "image_2",
            "origin_farm",
            "nutrition_highlights",
            "storage_tips",
            "is_organic",
            "is_featured",
            "is_best_seller",
            "is_special_offer",
            "popularity_score",
            "is_active",
            "initial_stock",
            "low_stock_threshold",
        ]
        read_only_fields = ["id", "slug"]

    def create(self, validated_data):
        initial_stock = validated_data.pop("initial_stock", 50)
        low_stock_threshold = validated_data.pop("low_stock_threshold", 10)
        product = super().create(validated_data)
        inv = getattr(product, "inventory", None)
        if inv:
            inv.stock_quantity = initial_stock
            inv.low_stock_threshold = low_stock_threshold
            inv.unit_label = product.unit
            inv.save()
        return product

    def update(self, instance, validated_data):
        initial_stock = validated_data.pop("initial_stock", None)
        low_stock_threshold = validated_data.pop("low_stock_threshold", None)
        product = super().update(instance, validated_data)
        inv = getattr(product, "inventory", None)
        if inv:
            if initial_stock is not None:
                inv.stock_quantity = initial_stock
            if low_stock_threshold is not None:
                inv.low_stock_threshold = low_stock_threshold
            inv.unit_label = product.unit
            inv.save()
        return product

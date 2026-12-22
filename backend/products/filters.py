import django_filters
from .models import Product


class ProductFilter(django_filters.FilterSet):
    category = django_filters.CharFilter(field_name="category__slug", lookup_expr="iexact")
    category_id = django_filters.NumberFilter(field_name="category__id")
    min_price = django_filters.NumberFilter(field_name="price", lookup_expr="gte")
    max_price = django_filters.NumberFilter(field_name="price", lookup_expr="lte")
    in_stock = django_filters.BooleanFilter(method="filter_in_stock")
    organic = django_filters.BooleanFilter(field_name="is_organic")
    featured = django_filters.BooleanFilter(field_name="is_featured")
    best_seller = django_filters.BooleanFilter(field_name="is_best_seller")
    special_offer = django_filters.BooleanFilter(field_name="is_special_offer")

    class Meta:
        model = Product
        fields = ["category", "category_id", "min_price", "max_price", "organic", "featured", "best_seller", "special_offer"]

    def filter_in_stock(self, queryset, name, value):
        if value:
            return queryset.filter(inventory__stock_quantity__gt=0)
        return queryset.filter(inventory__stock_quantity__lte=0)

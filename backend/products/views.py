from rest_framework import filters, parsers, viewsets
from django_filters.rest_framework import DjangoFilterBackend

from accounts.permissions import IsAdminOrReadOnly

from .filters import ProductFilter
from .models import Product
from .serializers import ProductDetailSerializer, ProductListSerializer, ProductWriteSerializer


class ProductViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminOrReadOnly]
    parser_classes = [parsers.MultiPartParser, parsers.FormParser, parsers.JSONParser]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_class = ProductFilter
    search_fields = ["name", "description", "sku", "category__name", "origin_farm"]
    ordering_fields = ["price", "popularity_score", "average_rating", "created_at", "name"]
    ordering = ["-popularity_score", "-created_at"]
    lookup_field = "slug"

    def get_queryset(self):
        qs = Product.objects.select_related("category", "inventory")
        if self.request.query_params.get("include_inactive") == "true" and (
            self.request.user.is_authenticated and getattr(self.request.user, "is_admin_user", False)
        ):
            return qs
        if self.action in ("update", "partial_update", "destroy"):
            return qs
        return qs.filter(is_active=True)

    def get_object(self):
        lookup = self.kwargs.get(self.lookup_field)
        qs = self.get_queryset()
        if str(lookup).isdigit():
            obj = qs.filter(pk=int(lookup)).first()
            if obj:
                self.check_object_permissions(self.request, obj)
                return obj
        return super().get_object()

    def get_serializer_class(self):
        if self.action in ("create", "update", "partial_update"):
            return ProductWriteSerializer
        if self.action == "retrieve":
            return ProductDetailSerializer
        return ProductListSerializer

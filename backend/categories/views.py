from django.db.models import Count, Q
from rest_framework import viewsets

from accounts.permissions import IsAdminOrReadOnly

from .models import Category
from .serializers import CategorySerializer


class CategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]
    lookup_field = "slug"

    def get_queryset(self):
        qs = Category.objects.annotate(
            product_count=Count("products", filter=Q(products__is_active=True))
        ).order_by("display_order", "name")
        if self.request.query_params.get("include_inactive") == "true" and (
            self.request.user.is_authenticated and getattr(self.request.user, "is_admin_user", False)
        ):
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

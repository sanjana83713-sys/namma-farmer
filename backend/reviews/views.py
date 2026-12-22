from rest_framework import permissions, viewsets
from rest_framework.exceptions import PermissionDenied

from orders.models import OrderItem

from .models import Review
from .serializers import ReviewSerializer


class ReviewViewSet(viewsets.ModelViewSet):
    serializer_class = ReviewSerializer

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        qs = Review.objects.select_related("user", "product")
        product_id = self.request.query_params.get("product")
        product_slug = self.request.query_params.get("product_slug")
        if product_id:
            qs = qs.filter(product_id=product_id)
        if product_slug:
            qs = qs.filter(product__slug=product_slug)
        return qs

    def perform_create(self, serializer):
        product = serializer.validated_data["product"]
        has_purchased = OrderItem.objects.filter(
            order__user=self.request.user, product=product
        ).exclude(order__status="cancelled").exists()
        existing = Review.objects.filter(product=product, user=self.request.user).first()
        if existing:
            for attr, val in serializer.validated_data.items():
                setattr(existing, attr, val)
            existing.is_verified_purchase = has_purchased
            existing.save()
            serializer.instance = existing
        else:
            serializer.save(user=self.request.user, is_verified_purchase=has_purchased)

    def perform_destroy(self, instance):
        if instance.user != self.request.user and not getattr(self.request.user, "is_admin_user", False):
            raise PermissionDenied("You can only delete your own review.")
        instance.delete()

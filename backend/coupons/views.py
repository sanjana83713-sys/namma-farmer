from decimal import Decimal
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from accounts.permissions import IsAdminRole

from .models import Coupon
from .serializers import CouponSerializer


class CouponViewSet(viewsets.ModelViewSet):
    serializer_class = CouponSerializer

    def get_permissions(self):
        if self.action in ("validate_code", "available"):
            return [permissions.AllowAny()]
        return [IsAdminRole()]

    def get_queryset(self):
        return Coupon.objects.all()

    @action(detail=False, methods=["get"])
    def available(self, request):
        now = timezone.now()
        coupons = Coupon.objects.filter(
            is_active=True, valid_from__lte=now, valid_until__gte=now
        )
        return Response(CouponSerializer(coupons, many=True).data)

    @action(detail=False, methods=["post"], url_path="validate")
    def validate_code(self, request):
        code = str(request.data.get("code", "")).upper().strip()
        if not code:
            return Response({"detail": "Please enter a coupon code."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            subtotal = Decimal(str(request.data.get("subtotal", "0")))
        except Exception:
            subtotal = Decimal("0")
        coupon = Coupon.objects.filter(code=code).first()
        if not coupon:
            return Response({"detail": "Invalid coupon code."}, status=status.HTTP_404_NOT_FOUND)
        valid, message = coupon.is_valid_for_amount(subtotal)
        if not valid:
            return Response({"detail": message}, status=status.HTTP_400_BAD_REQUEST)
        discount = coupon.calculate_discount(subtotal)
        return Response(
            {
                "valid": True,
                "code": coupon.code,
                "description": coupon.description,
                "discount_type": coupon.discount_type,
                "discount_value": str(coupon.discount_value),
                "discount_amount": str(discount),
                "message": f"Coupon {coupon.code} applied! You save ₹{discount:.2f}",
            }
        )

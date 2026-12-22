import random
from datetime import timedelta

from django.db.models import Count, DecimalField, Sum, Value
from django.db.models.functions import Coalesce
from django.utils import timezone
from rest_framework import generics, permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from products.models import Product

from .models import Address, PasswordResetCode, User, WishlistItem
from .permissions import IsAdminRole
from .serializers import (
    AddressSerializer,
    AdminCustomerSerializer,
    ChangePasswordSerializer,
    CustomTokenObtainPairSerializer,
    ForgotPasswordRequestSerializer,
    RegisterSerializer,
    ResetPasswordConfirmSerializer,
    UserSerializer,
    WishlistItemSerializer,
)


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": UserSerializer(user, context={"request": request}).data,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(TokenObtainPairView):
    permission_classes = [permissions.AllowAny]
    serializer_class = CustomTokenObtainPairSerializer


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get("refresh")
        if refresh_token:
            try:
                token = RefreshToken(refresh_token)
                token.blacklist()
            except Exception:
                pass
        return Response({"detail": "Successfully logged out."})


class ProfileView(generics.RetrieveUpdateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user


class ChangePasswordView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = request.user
        if not user.check_password(serializer.validated_data["current_password"]):
            return Response({"current_password": "Current password is incorrect."}, status=status.HTTP_400_BAD_REQUEST)
        user.set_password(serializer.validated_data["new_password"])
        user.save(update_fields=["password"])
        return Response({"detail": "Password updated successfully."})


class ForgotPasswordView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ForgotPasswordRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"].lower().strip()
        user = User.objects.filter(email=email).first()
        if not user:
            return Response(
                {"detail": "If an account exists with this email, a reset code has been generated."},
                status=status.HTTP_200_OK,
            )
        code = f"{random.randint(100000, 999999)}"
        PasswordResetCode.objects.create(
            user=user,
            code=code,
            expires_at=timezone.now() + timedelta(minutes=15),
        )
        # In production this code is emailed via SMTP. Return demo_code only when DEBUG is on.
        from django.conf import settings

        payload = {"detail": "Password reset code generated. Valid for 15 minutes."}
        if settings.DEBUG:
            payload["demo_reset_code"] = code
        return Response(payload)


class ResetPasswordConfirmView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ResetPasswordConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"].lower().strip()
        code = serializer.validated_data["code"].strip()
        new_password = serializer.validated_data["new_password"]

        user = User.objects.filter(email=email).first()
        if not user:
            return Response({"detail": "Invalid email or reset code."}, status=status.HTTP_400_BAD_REQUEST)
        reset_obj = PasswordResetCode.objects.filter(
            user=user, code=code, is_used=False, expires_at__gte=timezone.now()
        ).first()
        if not reset_obj:
            return Response({"detail": "Invalid or expired reset code."}, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(new_password)
        user.save(update_fields=["password"])
        reset_obj.is_used = True
        reset_obj.save(update_fields=["is_used"])
        return Response({"detail": "Password reset successful. Please log in with your new password."})


class AddressViewSet(viewsets.ModelViewSet):
    serializer_class = AddressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        is_first = not Address.objects.filter(user=self.request.user).exists()
        serializer.save(user=self.request.user, is_default=serializer.validated_data.get("is_default", is_first))


class WishlistViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    def list(self, request):
        items = WishlistItem.objects.filter(user=request.user).select_related(
            "product", "product__category", "product__inventory"
        )
        serializer = WishlistItemSerializer(items, many=True, context={"request": request})
        return Response(serializer.data)

    def create(self, request):
        product_id = request.data.get("product_id")
        if not product_id:
            return Response({"product_id": "This field is required."}, status=status.HTTP_400_BAD_REQUEST)
        product = Product.objects.filter(pk=product_id, is_active=True).first()
        if not product:
            return Response({"detail": "Product not found."}, status=status.HTTP_404_NOT_FOUND)
        item, created = WishlistItem.objects.get_or_create(user=request.user, product=product)
        serializer = WishlistItemSerializer(item, context={"request": request})
        return Response(serializer.data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)

    def toggle(self, request):
        product_id = request.data.get("product_id")
        product = Product.objects.filter(pk=product_id, is_active=True).first()
        if not product:
            return Response({"detail": "Product not found."}, status=status.HTTP_404_NOT_FOUND)
        existing = WishlistItem.objects.filter(user=request.user, product=product).first()
        if existing:
            existing.delete()
            return Response({"wishlisted": False, "product_id": product.id})
        WishlistItem.objects.create(user=request.user, product=product)
        return Response({"wishlisted": True, "product_id": product.id}, status=status.HTTP_201_CREATED)

    def destroy(self, request, pk=None):
        deleted, _ = WishlistItem.objects.filter(user=request.user, product_id=pk).delete()
        if not deleted:
            deleted, _ = WishlistItem.objects.filter(user=request.user, pk=pk).delete()
        if not deleted:
            return Response({"detail": "Item not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminCustomerViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AdminCustomerSerializer
    permission_classes = [IsAdminRole]

    def get_queryset(self):
        qs = User.objects.annotate(
            orders_count=Count("orders", distinct=True),
            total_spent=Coalesce(
                Sum("orders__total_amount"),
                Value(0),
                output_field=DecimalField(max_digits=12, decimal_places=2),
            ),
        ).order_by("-date_joined")
        search = self.request.query_params.get("search")
        if search:
            qs = qs.filter(full_name__icontains=search) | qs.filter(email__icontains=search)
        return qs

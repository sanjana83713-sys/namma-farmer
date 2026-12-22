from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    AddressViewSet,
    AdminCustomerViewSet,
    ChangePasswordView,
    ForgotPasswordView,
    LoginView,
    LogoutView,
    ProfileView,
    RegisterView,
    ResetPasswordConfirmView,
    WishlistViewSet,
)

router = DefaultRouter()
router.register(r"addresses", AddressViewSet, basename="addresses")
router.register(r"admin/customers", AdminCustomerViewSet, basename="admin-customers")

urlpatterns = [
    path("register/", RegisterView.as_view(), name="auth-register"),
    path("login/", LoginView.as_view(), name="auth-login"),
    path("refresh/", TokenRefreshView.as_view(), name="auth-refresh"),
    path("logout/", LogoutView.as_view(), name="auth-logout"),
    path("profile/", ProfileView.as_view(), name="auth-profile"),
    path("change-password/", ChangePasswordView.as_view(), name="auth-change-password"),
    path("forgot-password/", ForgotPasswordView.as_view(), name="auth-forgot-password"),
    path("reset-password/", ResetPasswordConfirmView.as_view(), name="auth-reset-password"),
    path("wishlist/", WishlistViewSet.as_view({"get": "list", "post": "create"}), name="wishlist-list"),
    path("wishlist/toggle/", WishlistViewSet.as_view({"post": "toggle"}), name="wishlist-toggle"),
    path("wishlist/<int:pk>/", WishlistViewSet.as_view({"delete": "destroy"}), name="wishlist-detail"),
    path("", include(router.urls)),
]


from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from orders.views import AdminDashboardAnalyticsView


# NAMMA FRAMER Homepage
def home(request):
    return JsonResponse({
        "application": "NAMMA FRAMER",
        "message": "Welcome to Namma Framer!",
        "description": "Fresh Vegetables, Delivered to Your Doorstep.",
        "status": "Backend Running Successfully",
        "version": "1.0"
    })


urlpatterns = [
    # Homepage
    path("", home, name="home"),

    # Django Admin
    path("admin/", admin.site.urls),

    # API Documentation
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),

    # App APIs
    path("api/auth/", include("accounts.urls")),
    path("api/categories/", include("categories.urls")),
    path("api/products/", include("products.urls")),
    path("api/inventory/", include("inventory.urls")),
    path("api/cart/", include("cart.urls")),
    path("api/coupons/", include("coupons.urls")),
    path("api/orders/", include("orders.urls")),
    path("api/payments/", include("payments.urls")),
    path("api/reviews/", include("reviews.urls")),

    # Admin Analytics
    path(
        "api/admin/analytics/",
        AdminDashboardAnalyticsView.as_view(),
        name="admin-analytics"
    ),
]

if settings.DEBUG:
    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT
    )

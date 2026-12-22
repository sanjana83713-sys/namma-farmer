from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import PaymentRecordViewSet, RazorpayCreateOrderView, RazorpayVerifyPaymentView

router = DefaultRouter()
router.register(r"records", PaymentRecordViewSet, basename="payment-records")

urlpatterns = [
    path("razorpay/create-order/", RazorpayCreateOrderView.as_view(), name="razorpay-create-order"),
    path("razorpay/verify/", RazorpayVerifyPaymentView.as_view(), name="razorpay-verify"),
    path("", include(router.urls)),
]

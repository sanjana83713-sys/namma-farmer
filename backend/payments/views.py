import hashlib
import hmac
import uuid

import razorpay
from django.conf import settings
from django.db import transaction
from rest_framework import permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminRole
from orders.models import Order, OrderStatusHistory

from .models import Payment
from .serializers import PaymentSerializer


def _has_razorpay_keys():
    return bool(settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET)


class RazorpayCreateOrderView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        order_id = request.data.get("order_id")
        order = Order.objects.filter(pk=order_id, user=request.user).first()
        if not order:
            return Response({"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND)

        amount_paise = int(round(float(order.total_amount) * 100))
        payment, _ = Payment.objects.get_or_create(
            order=order,
            user=request.user,
            defaults={
                "payment_method": "razorpay",
                "amount": order.total_amount,
                "status": Payment.Status.CREATED,
            },
        )

        if _has_razorpay_keys():
            try:
                client = razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))
                rzp_order = client.order.create(
                    {
                        "amount": amount_paise,
                        "currency": "INR",
                        "receipt": order.order_number,
                        "notes": {"order_number": order.order_number, "customer": order.customer_name},
                    }
                )
                payment.provider_order_id = rzp_order["id"]
                payment.is_sandbox = False
                payment.status = Payment.Status.CREATED
                payment.save()
                return Response(
                    {
                        "mode": "live",
                        "key_id": settings.RAZORPAY_KEY_ID,
                        "razorpay_order_id": rzp_order["id"],
                        "amount": amount_paise,
                        "currency": "INR",
                        "order_id": order.id,
                        "order_number": order.order_number,
                        "customer": {
                            "name": order.customer_name,
                            "email": order.email,
                            "contact": order.mobile_number,
                        },
                    }
                )
            except Exception as exc:
                return Response(
                    {"detail": f"Could not initialize Razorpay order: {exc}"},
                    status=status.HTTP_502_BAD_GATEWAY,
                )

        # Sandbox fallback when Razorpay keys are not configured in .env
        sandbox_order_id = f"order_sandbox_{uuid.uuid4().hex[:14]}"
        payment.provider_order_id = sandbox_order_id
        payment.is_sandbox = True
        payment.status = Payment.Status.CREATED
        payment.save()
        return Response(
            {
                "mode": "sandbox",
                "key_id": "",
                "razorpay_order_id": sandbox_order_id,
                "amount": amount_paise,
                "currency": "INR",
                "order_id": order.id,
                "order_number": order.order_number,
                "message": "Razorpay keys not configured in .env. Running in secure test sandbox mode.",
                "customer": {
                    "name": order.customer_name,
                    "email": order.email,
                    "contact": order.mobile_number,
                },
            }
        )


class RazorpayVerifyPaymentView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        order_id = request.data.get("order_id")
        rzp_order_id = request.data.get("razorpay_order_id", "")
        rzp_payment_id = request.data.get("razorpay_payment_id", "")
        rzp_signature = request.data.get("razorpay_signature", "")
        payment_channel = request.data.get("payment_channel", "upi")

        order = Order.objects.filter(pk=order_id, user=request.user).first()
        if not order:
            return Response({"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND)
        payment = Payment.objects.filter(order=order).first()
        if not payment:
            return Response({"detail": "Payment record not found."}, status=status.HTTP_404_NOT_FOUND)

        if _has_razorpay_keys() and not payment.is_sandbox:
            expected_sig = hmac.new(
                settings.RAZORPAY_KEY_SECRET.encode("utf-8"),
                f"{rzp_order_id}|{rzp_payment_id}".encode("utf-8"),
                hashlib.sha256,
            ).hexdigest()
            if not hmac.compare_digest(expected_sig, rzp_signature):
                payment.status = Payment.Status.FAILED
                payment.save(update_fields=["status", "updated_at"])
                order.payment_status = Order.PaymentStatus.FAILED
                order.save(update_fields=["payment_status", "updated_at"])
                return Response({"detail": "Payment signature verification failed."}, status=status.HTTP_400_BAD_REQUEST)
        elif not payment.is_sandbox:
            return Response({"detail": "Payment gateway mismatch."}, status=status.HTTP_400_BAD_REQUEST)
        else:
            # Sandbox verification
            if payment.provider_order_id != rzp_order_id:
                return Response({"detail": "Invalid sandbox order reference."}, status=status.HTTP_400_BAD_REQUEST)
            rzp_payment_id = rzp_payment_id or f"pay_sandbox_{uuid.uuid4().hex[:14]}"
            rzp_signature = "sandbox_verified"

        with transaction.atomic():
            payment.provider_payment_id = rzp_payment_id
            payment.provider_signature = rzp_signature
            payment.payment_channel = payment_channel
            payment.status = Payment.Status.PAID
            payment.save()

            order.payment_status = Order.PaymentStatus.PAID
            order.status = Order.Status.ORDER_CONFIRMED
            order.save(update_fields=["payment_status", "status", "updated_at"])
            OrderStatusHistory.objects.create(
                order=order,
                status=Order.Status.ORDER_CONFIRMED,
                note=f"Payment verified via {'Razorpay Sandbox' if payment.is_sandbox else 'Razorpay'} ({payment_channel.upper()}).",
                updated_by=request.user,
            )

        return Response(
            {
                "verified": True,
                "order_number": order.order_number,
                "payment": PaymentSerializer(payment).data,
            }
        )


class PaymentRecordViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = PaymentSerializer

    def get_permissions(self):
        if self.action == "list" and self.request.query_params.get("scope") == "all":
            return [IsAdminRole()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        qs = Payment.objects.select_related("order", "user")
        if self.request.user.is_admin_user and self.request.query_params.get("scope") == "all":
            status_filter = self.request.query_params.get("status")
            if status_filter:
                qs = qs.filter(status=status_filter)
            return qs
        return qs.filter(user=self.request.user)

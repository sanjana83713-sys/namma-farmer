from rest_framework import serializers
from .models import Payment


class PaymentSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source="order.order_number", read_only=True)
    customer_name = serializers.CharField(source="order.customer_name", read_only=True)
    customer_email = serializers.CharField(source="user.email", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Payment
        fields = [
            "id",
            "order",
            "order_number",
            "customer_name",
            "customer_email",
            "payment_method",
            "payment_channel",
            "provider_order_id",
            "provider_payment_id",
            "amount",
            "currency",
            "status",
            "status_display",
            "is_sandbox",
            "created_at",
            "updated_at",
        ]

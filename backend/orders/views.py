from datetime import timedelta
from decimal import Decimal

from django.conf import settings
from django.db import transaction
from django.db.models import Count, DecimalField, F, Sum, Value
from django.db.models.functions import Coalesce, TruncDate
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import IsAdminRole
from cart.models import Cart
from coupons.models import Coupon
from inventory.models import Inventory, InventoryTransaction
from payments.models import Payment
from products.models import Product

from .models import Order, OrderItem, OrderStatusHistory
from .serializers import CreateOrderSerializer, OrderSerializer


STATUS_MESSAGES = {
    Order.Status.ORDER_PLACED: "Order received by Namma Farmer.",
    Order.Status.ORDER_CONFIRMED: "Order confirmed and assigned to our farm hub.",
    Order.Status.PREPARING: "Hand-picking and quality-checking fresh vegetables.",
    Order.Status.OUT_FOR_DELIVERY: "Our delivery partner is on the way to your doorstep.",
    Order.Status.DELIVERED: "Order delivered fresh! Thank you for shopping with us.",
    Order.Status.CANCELLED: "Order has been cancelled.",
}


class OrderViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = Order.objects.select_related("user", "coupon").prefetch_related("items", "items__product", "status_history")
        if user.is_admin_user and self.request.query_params.get("scope") == "all":
            status_filter = self.request.query_params.get("status")
            if status_filter:
                qs = qs.filter(status=status_filter)
            search = self.request.query_params.get("search")
            if search:
                qs = qs.filter(order_number__icontains=search) | qs.filter(customer_name__icontains=search)
            return qs
        return qs.filter(user=user)

    def create(self, request):
        serializer = CreateOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        cart = Cart.objects.filter(user=request.user).first()
        if not cart or not cart.items.exists():
            return Response({"detail": "Your shopping cart is empty."}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            cart_items = list(cart.items.select_related("product", "product__inventory"))
            subtotal = Decimal("0.00")

            # Verify stock before creating order
            for ci in cart_items:
                inv = Inventory.objects.select_for_update().filter(product=ci.product).first()
                if not inv or inv.available_quantity < ci.quantity:
                    avail = inv.available_quantity if inv else 0
                    return Response(
                        {"detail": f"Only {avail} left in stock for {ci.product.name}."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                subtotal += ci.product.price * ci.quantity

            # Coupon handling
            coupon = None
            discount_amount = Decimal("0.00")
            coupon_code = data.get("coupon_code", "").upper().strip()
            if coupon_code:
                coupon = Coupon.objects.select_for_update().filter(code=coupon_code).first()
                if not coupon:
                    return Response({"coupon_code": "Invalid coupon code."}, status=status.HTTP_400_BAD_REQUEST)
                valid, msg = coupon.is_valid_for_amount(subtotal)
                if not valid:
                    return Response({"coupon_code": msg}, status=status.HTTP_400_BAD_REQUEST)
                discount_amount = coupon.calculate_discount(subtotal)

            delivery_charge = (
                Decimal("0.00")
                if subtotal >= Decimal(str(settings.FREE_DELIVERY_THRESHOLD))
                else Decimal(str(settings.STANDARD_DELIVERY_CHARGE))
            )
            total_amount = max(subtotal - discount_amount + delivery_charge, Decimal("0.00")).quantize(Decimal("0.01"))

            order = Order.objects.create(
                user=request.user,
                customer_name=data["customer_name"],
                mobile_number=data["mobile_number"],
                email=data["email"],
                delivery_address=data["delivery_address"],
                city=data["city"],
                state=data["state"],
                pin_code=data["pin_code"],
                delivery_slot=data.get("delivery_slot", "Express (45-60 mins)"),
                payment_method=data["payment_method"],
                payment_status=Order.PaymentStatus.PENDING,
                status=Order.Status.ORDER_PLACED,
                coupon=coupon,
                coupon_code=coupon.code if coupon else "",
                subtotal=subtotal.quantize(Decimal("0.01")),
                discount_amount=discount_amount.quantize(Decimal("0.01")),
                delivery_charge=delivery_charge.quantize(Decimal("0.01")),
                total_amount=total_amount,
                notes=data.get("notes", ""),
                estimated_delivery=timezone.now() + timedelta(hours=1),
            )

            for ci in cart_items:
                img_url = ""
                if ci.product.image:
                    try:
                        img_url = request.build_absolute_uri(ci.product.image.url)
                    except Exception:
                        img_url = ci.product.image.url
                OrderItem.objects.create(
                    order=order,
                    product=ci.product,
                    product_name=ci.product.name,
                    product_image=img_url,
                    unit=ci.product.unit,
                    unit_price=ci.product.price,
                    quantity=ci.quantity,
                    line_total=(ci.product.price * ci.quantity).quantize(Decimal("0.01")),
                )
                # Deduct inventory
                inv = Inventory.objects.select_for_update().get(product=ci.product)
                inv.stock_quantity = max(inv.stock_quantity - ci.quantity, 0)
                inv.save(update_fields=["stock_quantity", "updated_at"])
                InventoryTransaction.objects.create(
                    inventory=inv,
                    transaction_type=InventoryTransaction.TransactionType.SALE,
                    quantity_change=-ci.quantity,
                    note=f"Sold in order {order.order_number}",
                    created_by=request.user,
                )
                # Boost popularity
                Product.objects.filter(pk=ci.product.pk).update(popularity_score=F("popularity_score") + ci.quantity)

            if coupon:
                coupon.used_count = F("used_count") + 1
                coupon.save(update_fields=["used_count"])

            OrderStatusHistory.objects.create(
                order=order,
                status=Order.Status.ORDER_PLACED,
                note=STATUS_MESSAGES[Order.Status.ORDER_PLACED],
                updated_by=request.user,
            )

            # Create Payment record
            Payment.objects.create(
                order=order,
                user=request.user,
                payment_method=order.payment_method,
                amount=order.total_amount,
                status=Payment.Status.PENDING if order.payment_method == Order.PaymentMethod.COD else Payment.Status.CREATED,
            )

            # Clear cart for COD immediately; for Razorpay also clear now (payment can be completed/retried on order)
            cart.items.all().delete()

        order.refresh_from_db()
        return Response(OrderSerializer(order, context={"request": request}).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        order = self.get_object()
        if not order.can_cancel and not request.user.is_admin_user:
            return Response(
                {"detail": "This order can no longer be cancelled."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if order.status == Order.Status.CANCELLED:
            return Response({"detail": "Order is already cancelled."}, status=status.HTTP_400_BAD_REQUEST)

        reason = request.data.get("reason", "Cancelled by customer")
        with transaction.atomic():
            order.status = Order.Status.CANCELLED
            if order.payment_status == Order.PaymentStatus.PAID:
                order.payment_status = Order.PaymentStatus.REFUNDED
            order.save(update_fields=["status", "payment_status", "updated_at"])

            # Restore stock
            for item in order.items.select_related("product"):
                if item.product:
                    inv = Inventory.objects.select_for_update().filter(product=item.product).first()
                    if inv:
                        inv.stock_quantity += item.quantity
                        inv.save(update_fields=["stock_quantity", "updated_at"])
                        InventoryTransaction.objects.create(
                            inventory=inv,
                            transaction_type=InventoryTransaction.TransactionType.CANCEL_RESTORE,
                            quantity_change=item.quantity,
                            note=f"Restored from cancelled order {order.order_number}",
                            created_by=request.user,
                        )

            OrderStatusHistory.objects.create(
                order=order,
                status=Order.Status.CANCELLED,
                note=reason,
                updated_by=request.user,
            )
            Payment.objects.filter(order=order, status=Payment.Status.PAID).update(status=Payment.Status.REFUNDED)

        return Response(OrderSerializer(order, context={"request": request}).data)

    @action(detail=True, methods=["post", "patch"], permission_classes=[IsAdminRole], url_path="update-status")
    def update_status(self, request, pk=None):
        order = Order.objects.get(pk=pk)
        new_status = request.data.get("status")
        valid_statuses = dict(Order.Status.choices)
        if new_status not in valid_statuses:
            return Response({"status": "Invalid order status."}, status=status.HTTP_400_BAD_REQUEST)
        note = request.data.get("note", STATUS_MESSAGES.get(new_status, ""))
        with transaction.atomic():
            order.status = new_status
            if new_status == Order.Status.DELIVERED and order.payment_method == Order.PaymentMethod.COD:
                order.payment_status = Order.PaymentStatus.PAID
                Payment.objects.filter(order=order).update(status=Payment.Status.PAID)
            order.save(update_fields=["status", "payment_status", "updated_at"])
            OrderStatusHistory.objects.create(
                order=order,
                status=new_status,
                note=note,
                updated_by=request.user,
            )
        return Response(OrderSerializer(order, context={"request": request}).data)

    @action(detail=False, methods=["get"], url_path="track/(?P<order_number>[^/.]+)")
    def track(self, request, order_number=None):
        qs = Order.objects.prefetch_related("items", "status_history").filter(order_number__iexact=order_number)
        if not request.user.is_admin_user:
            qs = qs.filter(user=request.user)
        order = qs.first()
        if not order:
            return Response({"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response(OrderSerializer(order, context={"request": request}).data)


class AdminDashboardAnalyticsView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        now = timezone.now()
        today = now.date()
        days_ago_14 = today - timedelta(days=13)

        all_orders = Order.objects.all()
        valid_orders = all_orders.exclude(status=Order.Status.CANCELLED)

        total_sales = valid_orders.aggregate(
            total=Coalesce(Sum("total_amount"), Value(0), output_field=DecimalField(max_digits=12, decimal_places=2))
        )["total"]
        today_sales = valid_orders.filter(created_at__date=today).aggregate(
            total=Coalesce(Sum("total_amount"), Value(0), output_field=DecimalField(max_digits=12, decimal_places=2))
        )["total"]
        total_orders = all_orders.count()
        pending_orders = all_orders.filter(
            status__in=[Order.Status.ORDER_PLACED, Order.Status.ORDER_CONFIRMED, Order.Status.PREPARING]
        ).count()
        total_customers = User.objects.filter(role=User.Role.CUSTOMER).count()
        total_products = Product.objects.filter(is_active=True).count()
        low_stock_qs = Inventory.objects.select_related("product", "product__category").filter(
            stock_quantity__lte=F("low_stock_threshold")
        )
        low_stock_count = low_stock_qs.count()

        # Daily sales chart (last 14 days)
        daily_raw = (
            valid_orders.filter(created_at__date__gte=days_ago_14)
            .annotate(day=TruncDate("created_at"))
            .values("day")
            .annotate(
                revenue=Coalesce(Sum("total_amount"), Value(0), output_field=DecimalField(max_digits=12, decimal_places=2)),
                orders=Count("id"),
            )
            .order_by("day")
        )
        daily_map = {str(item["day"]): {"revenue": float(item["revenue"]), "orders": item["orders"]} for item in daily_raw}
        sales_trend = []
        for i in range(14):
            d = days_ago_14 + timedelta(days=i)
            key = str(d)
            sales_trend.append(
                {
                    "date": d.strftime("%d %b"),
                    "revenue": daily_map.get(key, {}).get("revenue", 0),
                    "orders": daily_map.get(key, {}).get("orders", 0),
                }
            )

        # Status breakdown
        status_breakdown = list(
            all_orders.values("status").annotate(count=Count("id")).order_by("-count")
        )
        status_labels = dict(Order.Status.choices)
        for row in status_breakdown:
            row["label"] = status_labels.get(row["status"], row["status"])

        # Top products
        top_products = list(
            OrderItem.objects.exclude(order__status=Order.Status.CANCELLED)
            .values("product_name")
            .annotate(
                units_sold=Sum("quantity"),
                revenue=Coalesce(Sum("line_total"), Value(0), output_field=DecimalField(max_digits=12, decimal_places=2)),
            )
            .order_by("-revenue")[:6]
        )
        for row in top_products:
            row["revenue"] = float(row["revenue"])

        # Category sales breakdown
        category_sales = list(
            OrderItem.objects.exclude(order__status=Order.Status.CANCELLED)
            .exclude(product__isnull=True)
            .values("product__category__name")
            .annotate(
                revenue=Coalesce(Sum("line_total"), Value(0), output_field=DecimalField(max_digits=12, decimal_places=2)),
                items=Sum("quantity"),
            )
            .order_by("-revenue")
        )
        category_chart = [
            {"category": row["product__category__name"] or "Other", "revenue": float(row["revenue"]), "items": row["items"]}
            for row in category_sales
        ]

        low_stock_alerts = [
            {
                "id": inv.id,
                "product_id": inv.product_id,
                "product_name": inv.product.name,
                "sku": inv.product.sku,
                "stock_quantity": inv.stock_quantity,
                "low_stock_threshold": inv.low_stock_threshold,
                "unit": inv.unit_label,
            }
            for inv in low_stock_qs[:10]
        ]

        recent_orders = OrderSerializer(
            all_orders.select_related("user").prefetch_related("items")[:6],
            many=True,
            context={"request": request},
        ).data

        return Response(
            {
                "kpis": {
                    "total_sales": float(total_sales),
                    "today_sales": float(today_sales),
                    "total_orders": total_orders,
                    "pending_orders": pending_orders,
                    "total_customers": total_customers,
                    "total_products": total_products,
                    "low_stock_count": low_stock_count,
                },
                "sales_trend": sales_trend,
                "status_breakdown": status_breakdown,
                "top_products": top_products,
                "category_sales": category_chart,
                "low_stock_alerts": low_stock_alerts,
                "recent_orders": recent_orders,
            }
        )

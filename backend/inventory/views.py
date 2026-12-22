from django.db.models import F
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from accounts.permissions import IsAdminRole

from .models import Inventory, InventoryTransaction
from .serializers import InventorySerializer, InventoryTransactionSerializer


class InventoryViewSet(viewsets.ModelViewSet):
    serializer_class = InventorySerializer
    permission_classes = [IsAdminRole]

    def get_queryset(self):
        qs = Inventory.objects.select_related("product", "product__category").order_by("stock_quantity")
        filter_type = self.request.query_params.get("status")
        if filter_type == "low":
            qs = qs.filter(stock_quantity__gt=0, stock_quantity__lte=F("low_stock_threshold"))
        elif filter_type == "out":
            qs = qs.filter(stock_quantity__lte=0)
        search = self.request.query_params.get("search")
        if search:
            qs = qs.filter(product__name__icontains=search) | qs.filter(product__sku__icontains=search)
        return qs

    @action(detail=True, methods=["post"])
    def adjust(self, request, pk=None):
        inventory = self.get_object()
        try:
            delta = int(request.data.get("quantity_change", 0))
        except (TypeError, ValueError):
            return Response({"quantity_change": "Must be an integer."}, status=status.HTTP_400_BAD_REQUEST)
        tx_type = request.data.get("transaction_type", InventoryTransaction.TransactionType.RESTOCK)
        note = request.data.get("note", "")
        new_qty = inventory.stock_quantity + delta
        if new_qty < 0:
            return Response({"detail": "Stock quantity cannot become negative."}, status=status.HTTP_400_BAD_REQUEST)
        inventory.stock_quantity = new_qty
        if delta > 0:
            inventory.last_restocked_at = timezone.now()
        if "low_stock_threshold" in request.data:
            inventory.low_stock_threshold = max(0, int(request.data["low_stock_threshold"]))
        inventory.save()
        InventoryTransaction.objects.create(
            inventory=inventory,
            transaction_type=tx_type,
            quantity_change=delta,
            note=note or f"Adjusted by {delta}",
            created_by=request.user,
        )
        return Response(InventorySerializer(inventory, context={"request": request}).data)

    @action(detail=True, methods=["get"])
    def transactions(self, request, pk=None):
        inventory = self.get_object()
        serializer = InventoryTransactionSerializer(inventory.transactions.all()[:50], many=True)
        return Response(serializer.data)

    @action(detail=False, methods=["get"])
    def alerts(self, request):
        low = Inventory.objects.select_related("product", "product__category").filter(
            stock_quantity__lte=F("low_stock_threshold")
        )
        serializer = InventorySerializer(low, many=True, context={"request": request})
        return Response(serializer.data)

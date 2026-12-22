from django.conf import settings
from django.db import models


class Inventory(models.Model):
    product = models.OneToOneField(
        "products.Product", on_delete=models.CASCADE, related_name="inventory"
    )
    stock_quantity = models.PositiveIntegerField(default=50)
    low_stock_threshold = models.PositiveIntegerField(default=10)
    reserved_quantity = models.PositiveIntegerField(default=0)
    unit_label = models.CharField(max_length=40, default="packs")
    last_restocked_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Inventories"
        ordering = ["stock_quantity", "product__name"]

    @property
    def available_quantity(self):
        return max(self.stock_quantity - self.reserved_quantity, 0)

    @property
    def is_low_stock(self):
        return 0 < self.available_quantity <= self.low_stock_threshold

    @property
    def is_out_of_stock(self):
        return self.available_quantity <= 0

    def __str__(self):
        return f"{self.product.name}: {self.stock_quantity} {self.unit_label}"


class InventoryTransaction(models.Model):
    class TransactionType(models.TextChoices):
        RESTOCK = "restock", "Restock"
        SALE = "sale", "Sale"
        ADJUSTMENT = "adjustment", "Manual Adjustment"
        CANCEL_RESTORE = "cancel_restore", "Order Cancel Restore"

    inventory = models.ForeignKey(
        Inventory, on_delete=models.CASCADE, related_name="transactions"
    )
    transaction_type = models.CharField(max_length=30, choices=TransactionType.choices)
    quantity_change = models.IntegerField()
    note = models.CharField(max_length=255, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

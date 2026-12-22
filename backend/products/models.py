from decimal import Decimal
from django.db import models
from django.utils.text import slugify


class Product(models.Model):
    category = models.ForeignKey(
        "categories.Category", on_delete=models.PROTECT, related_name="products"
    )
    name = models.CharField(max_length=180, db_index=True)
    slug = models.SlugField(max_length=200, unique=True, blank=True)
    sku = models.CharField(max_length=50, unique=True)
    description = models.TextField()
    unit = models.CharField(max_length=40, default="1 kg")
    price = models.DecimalField(max_digits=10, decimal_places=2)
    original_price = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    image = models.ImageField(upload_to="products/", blank=True, null=True)
    image_2 = models.ImageField(upload_to="products/", blank=True, null=True)
    origin_farm = models.CharField(max_length=160, blank=True, default="Kolar Valley Farms, Karnataka")
    nutrition_highlights = models.CharField(max_length=255, blank=True, default="Rich in vitamins, fiber & minerals")
    storage_tips = models.CharField(max_length=255, blank=True, default="Store in a cool, dry place or refrigerate")
    is_organic = models.BooleanField(default=False)
    is_featured = models.BooleanField(default=False)
    is_best_seller = models.BooleanField(default=False)
    is_special_offer = models.BooleanField(default=False)
    average_rating = models.DecimalField(max_digits=3, decimal_places=2, default=Decimal("0.00"))
    review_count = models.PositiveIntegerField(default=0)
    popularity_score = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-popularity_score", "-created_at"]
        constraints = [
            models.CheckConstraint(condition=models.Q(price__gte=0), name="product_price_non_negative"),
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name)
            slug = base
            counter = 1
            while Product.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base}-{counter}"
                counter += 1
            self.slug = slug
        if not self.original_price or self.original_price < self.price:
            self.original_price = self.price
        super().save(*args, **kwargs)

    @property
    def discount_percentage(self):
        if self.original_price and self.original_price > self.price and self.original_price > 0:
            diff = self.original_price - self.price
            return int(round((diff / self.original_price) * 100))
        return 0

    @property
    def stock_quantity(self):
        inv = getattr(self, "inventory", None)
        return inv.available_quantity if inv else 0

    @property
    def is_in_stock(self):
        return self.stock_quantity > 0

    def __str__(self):
        return f"{self.name} ({self.unit})"

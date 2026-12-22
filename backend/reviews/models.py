from decimal import Decimal
from django.conf import settings
from django.db import models
from django.db.models import Avg, Count


class Review(models.Model):
    product = models.ForeignKey(
        "products.Product", on_delete=models.CASCADE, related_name="reviews"
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reviews"
    )
    rating = models.PositiveSmallIntegerField()
    title = models.CharField(max_length=120, blank=True)
    comment = models.TextField()
    is_verified_purchase = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["product", "user"], name="unique_product_user_review"),
            models.CheckConstraint(
                condition=models.Q(rating__gte=1) & models.Q(rating__lte=5),
                name="review_rating_1_to_5",
            ),
        ]

    def update_product_rating(self):
        stats = self.product.reviews.aggregate(avg=Avg("rating"), count=Count("id"))
        self.product.average_rating = Decimal(str(round(stats["avg"] or 0, 2)))
        self.product.review_count = stats["count"] or 0
        self.product.save(update_fields=["average_rating", "review_count"])

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        self.update_product_rating()

    def delete(self, *args, **kwargs):
        product = self.product
        super().delete(*args, **kwargs)
        stats = product.reviews.aggregate(avg=Avg("rating"), count=Count("id"))
        product.average_rating = Decimal(str(round(stats["avg"] or 0, 2)))
        product.review_count = stats["count"] or 0
        product.save(update_fields=["average_rating", "review_count"])

    def __str__(self):
        return f"{self.product.name} - {self.rating}★ by {self.user.full_name}"

from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from products.models import Product

from .models import Cart, CartItem
from .serializers import CartSerializer


def get_or_create_user_cart(user):
    cart, _ = Cart.objects.get_or_create(user=user)
    return cart


class CartView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        cart = get_or_create_user_cart(request.user)
        return Response(CartSerializer(cart, context={"request": request}).data)

    def delete(self, request):
        cart = get_or_create_user_cart(request.user)
        cart.items.all().delete()
        return Response(CartSerializer(cart, context={"request": request}).data)


class CartItemAddView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        product_id = request.data.get("product_id")
        try:
            quantity = int(request.data.get("quantity", 1))
        except (TypeError, ValueError):
            return Response({"quantity": "Must be a positive integer."}, status=status.HTTP_400_BAD_REQUEST)
        if quantity < 1:
            return Response({"quantity": "Must be at least 1."}, status=status.HTTP_400_BAD_REQUEST)

        product = Product.objects.select_related("inventory").filter(pk=product_id, is_active=True).first()
        if not product:
            return Response({"detail": "Product not found."}, status=status.HTTP_404_NOT_FOUND)
        if product.stock_quantity < 1:
            return Response({"detail": f"{product.name} is currently out of stock."}, status=status.HTTP_400_BAD_REQUEST)

        cart = get_or_create_user_cart(request.user)
        item, created = CartItem.objects.get_or_create(
            cart=cart, product=product, defaults={"quantity": min(quantity, product.stock_quantity)}
        )
        if not created:
            new_qty = item.quantity + quantity
            if new_qty > product.stock_quantity:
                return Response(
                    {"detail": f"Only {product.stock_quantity} available in stock."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            item.quantity = new_qty
            item.save(update_fields=["quantity"])
        return Response(CartSerializer(cart, context={"request": request}).data, status=status.HTTP_200_OK)


class CartItemDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, pk):
        cart = get_or_create_user_cart(request.user)
        item = CartItem.objects.select_related("product", "product__inventory").filter(cart=cart, pk=pk).first()
        if not item:
            return Response({"detail": "Cart item not found."}, status=status.HTTP_404_NOT_FOUND)
        try:
            quantity = int(request.data.get("quantity", 1))
        except (TypeError, ValueError):
            return Response({"quantity": "Must be an integer."}, status=status.HTTP_400_BAD_REQUEST)
        if quantity <= 0:
            item.delete()
        else:
            if quantity > item.product.stock_quantity:
                return Response(
                    {"detail": f"Only {item.product.stock_quantity} available in stock."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            item.quantity = quantity
            item.save(update_fields=["quantity"])
        return Response(CartSerializer(cart, context={"request": request}).data)

    def delete(self, request, pk):
        cart = get_or_create_user_cart(request.user)
        CartItem.objects.filter(cart=cart, pk=pk).delete()
        return Response(CartSerializer(cart, context={"request": request}).data)

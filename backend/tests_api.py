from decimal import Decimal
from django.core.management import call_command
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from inventory.models import Inventory
from orders.models import Order
from products.models import Product


class NammaFarmerAPITests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_data")

    def _login(self, email, password):
        res = self.client.post("/api/auth/login/", {"email": email, "password": password}, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK, res.data)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")
        return res.data

    def test_public_catalog_search_and_filter(self):
        cat_res = self.client.get("/api/categories/")
        self.assertEqual(cat_res.status_code, 200)
        self.assertEqual(len(cat_res.data["results"]), 6)

        prod_res = self.client.get("/api/products/?search=tomato")
        self.assertEqual(prod_res.status_code, 200)
        self.assertGreaterEqual(len(prod_res.data["results"]), 1)

        org_res = self.client.get("/api/products/?organic=true")
        self.assertEqual(org_res.status_code, 200)
        self.assertTrue(all(p["is_organic"] for p in org_res.data["results"]))

    def test_registration_cart_coupon_and_cod_order_lifecycle(self):
        reg = self.client.post(
            "/api/auth/register/",
            {
                "full_name": "Test Buyer",
                "email": "buyer@test.com",
                "phone": "9998887776",
                "password": "password123",
                "confirm_password": "password123",
            },
            format="json",
        )
        self.assertEqual(reg.status_code, 201)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {reg.data['access']}")

        product = Product.objects.get(sku="NF-FR-002")  # Apples ₹165
        initial_stock = Inventory.objects.get(product=product).stock_quantity

        # Add 2 apples (₹330 -> eligible for FRESH15)
        add = self.client.post("/api/cart/items/", {"product_id": product.id, "quantity": 2}, format="json")
        self.assertEqual(add.status_code, 200)
        self.assertEqual(add.data["total_items"], 2)

        # Validate coupon
        coup = self.client.post("/api/coupons/validate/", {"code": "FRESH15", "subtotal": "330.00"}, format="json")
        self.assertEqual(coup.status_code, 200)
        self.assertTrue(coup.data["valid"])

        # Place COD order
        ord_res = self.client.post(
            "/api/orders/",
            {
                "customer_name": "Test Buyer",
                "mobile_number": "9998887776",
                "email": "buyer@test.com",
                "delivery_address": "12 Green Lane",
                "city": "Bengaluru",
                "state": "Karnataka",
                "pin_code": "560038",
                "payment_method": "cod",
                "coupon_code": "FRESH15",
            },
            format="json",
        )
        self.assertEqual(ord_res.status_code, 201, ord_res.data)
        self.assertEqual(Inventory.objects.get(product=product).stock_quantity, initial_stock - 2)
        self.assertGreater(Decimal(ord_res.data["discount_amount"]), 0)

        # Cancel order -> restores stock
        order_id = ord_res.data["id"]
        cancel_res = self.client.post(f"/api/orders/{order_id}/cancel/", {"reason": "Testing cancel"}, format="json")
        self.assertEqual(cancel_res.status_code, 200)
        self.assertEqual(cancel_res.data["status"], "cancelled")
        self.assertEqual(Inventory.objects.get(product=product).stock_quantity, initial_stock)

    def test_razorpay_sandbox_payment_verification(self):
        self._login("arjun@example.com", "fresh123")
        prod = Product.objects.get(sku="NF-DE-001")
        self.client.post("/api/cart/items/", {"product_id": prod.id, "quantity": 2}, format="json")
        ord_res = self.client.post(
            "/api/orders/",
            {
                "customer_name": "Arjun Sharma",
                "mobile_number": "9845012345",
                "email": "arjun@example.com",
                "delivery_address": "42 Indiranagar",
                "city": "Bengaluru",
                "state": "Karnataka",
                "pin_code": "560038",
                "payment_method": "razorpay",
            },
            format="json",
        )
        self.assertEqual(ord_res.status_code, 201)
        order_id = ord_res.data["id"]

        rzp = self.client.post("/api/payments/razorpay/create-order/", {"order_id": order_id}, format="json")
        self.assertEqual(rzp.status_code, 200)
        self.assertEqual(rzp.data["mode"], "sandbox")

        ver = self.client.post(
            "/api/payments/razorpay/verify/",
            {
                "order_id": order_id,
                "razorpay_order_id": rzp.data["razorpay_order_id"],
                "payment_channel": "upi",
            },
            format="json",
        )
        self.assertEqual(ver.status_code, 200)
        self.assertTrue(ver.data["verified"])
        order = Order.objects.get(pk=order_id)
        self.assertEqual(order.payment_status, "paid")
        self.assertEqual(order.status, "order_confirmed")

    def test_admin_permissions_and_analytics(self):
        # Customer cannot access admin analytics
        self._login("arjun@example.com", "fresh123")
        denied = self.client.get("/api/admin/analytics/")
        self.assertEqual(denied.status_code, 403)

        # Admin can access analytics
        self._login("admin@nammafarmer.in", "admin123")
        ok = self.client.get("/api/admin/analytics/")
        self.assertEqual(ok.status_code, 200)
        self.assertIn("kpis", ok.data)
        self.assertIn("sales_trend", ok.data)
        self.assertGreater(ok.data["kpis"]["total_products"], 0)

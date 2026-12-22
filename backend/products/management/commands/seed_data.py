import os
from datetime import timedelta
from decimal import Decimal
from pathlib import Path

from django.conf import settings
from django.core.files import File
from django.core.management.base import BaseCommand
from django.utils import timezone

from accounts.models import Address, User, WishlistItem
from categories.models import Category
from coupons.models import Coupon
from inventory.models import Inventory, InventoryTransaction
from orders.models import Order, OrderItem, OrderStatusHistory
from payments.models import Payment
from products.models import Product
from reviews.models import Review


class Command(BaseCommand):
    help = "Seed NAMMA FARMER database with realistic categories, vegetables, users, coupons, reviews, and orders."

    def handle(self, *args, **options):
        self.stdout.write("Seeding NAMMA FARMER database...")
        media_root = Path(settings.MEDIA_ROOT)

        # 1. Users
        admin_user, _ = User.objects.get_or_create(
            email="admin@nammafarmer.in",
            defaults={
                "full_name": "Namma Farmer Admin",
                "phone": "9876543210",
                "role": User.Role.ADMIN,
                "is_staff": True,
                "is_superuser": True,
                "preferred_location": "Indiranagar, Bengaluru",
            },
        )
        admin_user.set_password("admin123")
        admin_user.save()

        customer_specs = [
            ("arjun@example.com", "Arjun Sharma", "9845012345", "Indiranagar, Bengaluru"),
            ("priya@example.com", "Priya Nair", "9845098765", "Koramangala, Bengaluru"),
            ("karthik@example.com", "Karthik Reddy", "9900112233", "Jayanagar, Bengaluru"),
            ("meera@example.com", "Meera Iyer", "9880445566", "HSR Layout, Bengaluru"),
        ]
        customers = []
        for email, name, phone, loc in customer_specs:
            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    "full_name": name,
                    "phone": phone,
                    "role": User.Role.CUSTOMER,
                    "preferred_location": loc,
                },
            )
            if created:
                user.set_password("fresh123")
                user.save()
            customers.append(user)

        demo_customer = customers[0]
        Address.objects.get_or_create(
            user=demo_customer,
            label="home",
            defaults={
                "recipient_name": "Arjun Sharma",
                "mobile_number": "9845012345",
                "street_address": "No. 42, 12th Main Road, HAL 2nd Stage",
                "landmark": "Near Indiranagar Metro",
                "city": "Bengaluru",
                "state": "Karnataka",
                "pin_code": "560038",
                "is_default": True,
            },
        )

        # 2. Categories
        category_data = [
            {
                "name": "Leafy Vegetables",
                "slug": "leafy-vegetables",
                "description": "Crisp, farm-fresh spinach, coriander, methi, and curry leaves harvested at dawn.",
                "icon_name": "Leaf",
                "display_order": 1,
                "image_file": "categories/leafy.jpg",
            },
            {
                "name": "Root Vegetables",
                "slug": "root-vegetables",
                "description": "Earthy, nutrient-rich carrots, potatoes, onions, beetroot, and sweet ginger.",
                "icon_name": "Carrot",
                "display_order": 2,
                "image_file": "categories/roots.jpg",
            },
            {
                "name": "Fresh Fruits",
                "slug": "fresh-fruits",
                "description": "Naturally ripened bananas, mangoes, apples, pomegranates, and seasonal berries.",
                "icon_name": "Apple",
                "display_order": 3,
                "image_file": "categories/fruits.jpg",
            },
            {
                "name": "Organic Vegetables",
                "slug": "organic-vegetables",
                "description": "100% pesticide-free, certified organic produce directly from partner farms.",
                "icon_name": "Sprout",
                "display_order": 4,
                "image_file": "categories/organic.jpg",
            },
            {
                "name": "Seasonal Vegetables",
                "slug": "seasonal-vegetables",
                "description": "Peak-season harvests like broccoli, sweet corn, green peas, and bell peppers.",
                "icon_name": "Sun",
                "display_order": 5,
                "image_file": "categories/seasonal.jpg",
            },
            {
                "name": "Daily Essentials",
                "slug": "daily-essentials",
                "description": "Kitchen staples you need every day: tomatoes, chillies, garlic, lemon & beans.",
                "icon_name": "ShoppingBasket",
                "display_order": 6,
                "image_file": "categories/essentials.jpg",
            },
        ]

        cat_map = {}
        for c in category_data:
            img_file = c.pop("image_file")
            cat, _ = Category.objects.update_or_create(slug=c["slug"], defaults=c)
            full_img = media_root / img_file
            if full_img.exists() and not cat.image:
                with open(full_img, "rb") as f:
                    cat.image.save(full_img.name, File(f), save=True)
            cat_map[cat.slug] = cat

        # 3. Products (18 rich Indian vegetables & fruits)
        products_data = [
            # Leafy
            {
                "sku": "NF-LF-001", "name": "Fresh Palak (Spinach)", "category": "leafy-vegetables",
                "unit": "250 g bunch", "price": "24.00", "original_price": "32.00", "stock": 65,
                "is_organic": True, "is_featured": True, "is_best_seller": True, "is_special_offer": True,
                "popularity": 180, "origin": "Hoskote Organic Hub, Karnataka",
                "desc": "Tender, dark green palak leaves picked early morning. Triple-rinsed and packed to stay crisp for days.",
                "img": "products/palak.jpg",
            },
            {
                "sku": "NF-LF-002", "name": "Coriander Leaves (Dhania)", "category": "leafy-vegetables",
                "unit": "100 g bunch", "price": "15.00", "original_price": "20.00", "stock": 90,
                "is_organic": False, "is_featured": False, "is_best_seller": True, "is_special_offer": False,
                "popularity": 150, "origin": "Chikkaballapur Farms",
                "desc": "Aromatic desi coriander leaves ideal for chutneys, dals, curries, and everyday garnishing.",
                "img": "products/coriander.jpg",
            },
            {
                "sku": "NF-LF-003", "name": "Fresh Methi (Fenugreek)", "category": "leafy-vegetables",
                "unit": "250 g bunch", "price": "28.00", "original_price": "35.00", "stock": 8,
                "is_organic": True, "is_featured": False, "is_best_seller": False, "is_special_offer": True,
                "popularity": 95, "origin": "Kolar Green Belt",
                "desc": "Fragrant, farm-cut methi leaves with soft stems — great for parathas, sabzi, and dal.",
                "img": "products/methi.jpg",
            },
            # Root
            {
                "sku": "NF-RT-001", "name": "Ooty Orange Carrots", "category": "root-vegetables",
                "unit": "500 g", "price": "36.00", "original_price": "48.00", "stock": 55,
                "is_organic": False, "is_featured": True, "is_best_seller": True, "is_special_offer": True,
                "popularity": 165, "origin": "Nilgiris Highland Farms",
                "desc": "Sweet, crunchy Ooty carrots loaded with beta-carotene. Perfect for salads, juices, and halwa.",
                "img": "products/carrots.jpg",
            },
            {
                "sku": "NF-RT-002", "name": "Farm Fresh Potatoes (Aloo)", "category": "root-vegetables",
                "unit": "1 kg", "price": "34.00", "original_price": "42.00", "stock": 120,
                "is_organic": False, "is_featured": False, "is_best_seller": True, "is_special_offer": False,
                "popularity": 210, "origin": "Hassan Potato Co-op",
                "desc": "Firm, thin-skinned everyday potatoes ideal for roasting, curries, parathas, and crispy fries.",
                "img": "products/potatoes.jpg",
            },
            {
                "sku": "NF-RT-003", "name": "Nashik Red Onions", "category": "root-vegetables",
                "unit": "1 kg", "price": "42.00", "original_price": "55.00", "stock": 110,
                "is_organic": False, "is_featured": True, "is_best_seller": True, "is_special_offer": False,
                "popularity": 225, "origin": "Nashik Farmers Collective",
                "desc": "Pungent, evenly sized red onions hand-graded for zero sprouting and rich flavour in every tadka.",
                "img": "products/onions.jpg",
            },
            {
                "sku": "NF-RT-004", "name": "Fresh Red Beetroot", "category": "root-vegetables",
                "unit": "500 g", "price": "30.00", "original_price": "38.00", "stock": 6,
                "is_organic": True, "is_featured": False, "is_best_seller": False, "is_special_offer": True,
                "popularity": 88, "origin": "Mandya Valley Farms",
                "desc": "Deep ruby-red, naturally sweet beetroot packed with iron, folate, and antioxidants.",
                "img": "products/beetroot.jpg",
            },
            # Fresh Fruits
            {
                "sku": "NF-FR-001", "name": "Yelakki Bananas", "category": "fresh-fruits",
                "unit": "500 g (~6-7 pcs)", "price": "54.00", "original_price": "68.00", "stock": 75,
                "is_organic": True, "is_featured": True, "is_best_seller": True, "is_special_offer": False,
                "popularity": 190, "origin": "Nanjangud Plantations",
                "desc": "Small, honey-sweet Yelakki bananas naturally ripened without carbide.",
                "img": "products/bananas.jpg",
            },
            {
                "sku": "NF-FR-002", "name": "Kashmir Shimla Apples", "category": "fresh-fruits",
                "unit": "1 kg (~5-6 pcs)", "price": "165.00", "original_price": "210.00", "stock": 40,
                "is_organic": False, "is_featured": True, "is_best_seller": False, "is_special_offer": True,
                "popularity": 145, "origin": "Himachal Orchards",
                "desc": "Crisp, juicy red apples with natural wax-free shine and balanced sweet-tart crunch.",
                "img": "products/apples.jpg",
            },
            {
                "sku": "NF-FR-003", "name": "Bhagwa Pomegranate", "category": "fresh-fruits",
                "unit": "500 g (~2-3 pcs)", "price": "98.00", "original_price": "125.00", "stock": 35,
                "is_organic": False, "is_featured": False, "is_best_seller": True, "is_special_offer": False,
                "popularity": 130, "origin": "Solapur Growers Guild",
                "desc": "Ruby-red soft seeds bursting with sweet antioxidant-rich juice.",
                "img": "products/pomegranate.jpg",
            },
            # Organic
            {
                "sku": "NF-OR-001", "name": "Organic Broccoli", "category": "organic-vegetables",
                "unit": "1 pc (~350 g)", "price": "62.00", "original_price": "85.00", "stock": 32,
                "is_organic": True, "is_featured": True, "is_best_seller": True, "is_special_offer": True,
                "popularity": 158, "origin": "Devanahalli Organic Estates",
                "desc": "Compact, vibrant green organic broccoli florets grown with natural compost.",
                "img": "products/broccoli.jpg",
            },
            {
                "sku": "NF-OR-002", "name": "Organic Cherry Tomatoes", "category": "organic-vegetables",
                "unit": "250 g pack", "price": "58.00", "original_price": "75.00", "stock": 28,
                "is_organic": True, "is_featured": True, "is_best_seller": False, "is_special_offer": True,
                "popularity": 122, "origin": "Anekal Hydroponic Farms",
                "desc": "Bite-sized, sweet and juicy vine-ripened cherry tomatoes ideal for salads and roasting.",
                "img": "products/cherry-tomatoes.jpg",
            },
            {
                "sku": "NF-OR-003", "name": "Organic Purple Brinjal", "category": "organic-vegetables",
                "unit": "500 g", "price": "38.00", "original_price": "48.00", "stock": 9,
                "is_organic": True, "is_featured": False, "is_best_seller": False, "is_special_offer": False,
                "popularity": 76, "origin": "Kanakapura Eco Farm",
                "desc": "Glossy, tender organic brinjals perfect for bharta, sambar, and stuffed curries.",
                "img": "products/brinjal.jpg",
            },
            # Seasonal
            {
                "sku": "NF-SE-001", "name": "Tri-Colour Bell Peppers", "category": "seasonal-vegetables",
                "unit": "500 g combo", "price": "89.00", "original_price": "120.00", "stock": 24,
                "is_organic": False, "is_featured": True, "is_best_seller": False, "is_special_offer": True,
                "popularity": 140, "origin": "Malur Polyhouse Farms",
                "desc": "Crisp green, red, and yellow capsicum trio for stir-fries, pastas, and grilling.",
                "img": "products/capsicum.jpg",
            },
            {
                "sku": "NF-SE-002", "name": "Fresh Sweet Corn", "category": "seasonal-vegetables",
                "unit": "2 cobs", "price": "44.00", "original_price": "56.00", "stock": 48,
                "is_organic": False, "is_featured": False, "is_best_seller": True, "is_special_offer": False,
                "popularity": 135, "origin": "Doddaballapur Farms",
                "desc": "Plump, milky sweet corn kernels picked at peak sugar content for boiling or grilling.",
                "img": "products/corn.jpg",
            },
            {
                "sku": "NF-SE-003", "name": "Tender Green Peas (Matar)", "category": "seasonal-vegetables",
                "unit": "500 g pods", "price": "52.00", "original_price": "68.00", "stock": 5,
                "is_organic": False, "is_featured": False, "is_best_seller": False, "is_special_offer": True,
                "popularity": 118, "origin": "Ooty Cool-Season Hub",
                "desc": "Sweet, plump seasonal green peas packed in crisp fresh pods.",
                "img": "products/peas.jpg",
            },
            # Daily Essentials
            {
                "sku": "NF-DE-001", "name": "Hybrid Country Tomatoes", "category": "daily-essentials",
                "unit": "1 kg", "price": "38.00", "original_price": "52.00", "stock": 140,
                "is_organic": False, "is_featured": True, "is_best_seller": True, "is_special_offer": True,
                "popularity": 240, "origin": "Kolar Tomato Mandi Direct",
                "desc": "Firm, tangy-sweet ripe red tomatoes straight from Kolar farms every single morning.",
                "img": "products/tomatoes.jpg",
            },
            {
                "sku": "NF-DE-002", "name": "Fresh Green Chillies & Lemon Pack", "category": "daily-essentials",
                "unit": "250 g combo", "price": "29.00", "original_price": "39.00", "stock": 80,
                "is_organic": False, "is_featured": False, "is_best_seller": True, "is_special_offer": False,
                "popularity": 170, "origin": "Tumkur Smallholder Farms",
                "desc": "Everyday kitchen combo of zesty juicy lemons and spicy thin green chillies.",
                "img": "products/chilli-lemon.jpg",
            },
        ]

        product_map = {}
        for p in products_data:
            prod, _ = Product.objects.update_or_create(
                sku=p["sku"],
                defaults={
                    "category": cat_map[p["category"]],
                    "name": p["name"],
                    "description": p["desc"],
                    "unit": p["unit"],
                    "price": Decimal(p["price"]),
                    "original_price": Decimal(p["original_price"]),
                    "origin_farm": p["origin"],
                    "is_organic": p["is_organic"],
                    "is_featured": p["is_featured"],
                    "is_best_seller": p["is_best_seller"],
                    "is_special_offer": p["is_special_offer"],
                    "popularity_score": p["popularity"],
                    "is_active": True,
                },
            )
            full_img = media_root / p["img"]
            if full_img.exists() and not prod.image:
                with open(full_img, "rb") as f:
                    prod.image.save(full_img.name, File(f), save=True)
            inv, _ = Inventory.objects.get_or_create(product=prod)
            inv.stock_quantity = p["stock"]
            inv.low_stock_threshold = 10
            inv.unit_label = p["unit"]
            inv.save()
            product_map[p["sku"]] = prod

        # 4. Coupons
        now = timezone.now()
        coupons_data = [
            ("FRESH15", "15% off on fresh vegetables above ₹299", "percentage", "15.00", "299.00", "150.00"),
            ("NAMMA50", "Flat ₹50 off on orders above ₹399", "fixed", "50.00", "399.00", None),
            ("ORGANIC20", "20% off on organic harvest baskets above ₹599", "percentage", "20.00", "599.00", "200.00"),
        ]
        for code, desc, dtype, val, min_amt, max_disc in coupons_data:
            Coupon.objects.update_or_create(
                code=code,
                defaults={
                    "description": desc,
                    "discount_type": dtype,
                    "discount_value": Decimal(val),
                    "min_order_amount": Decimal(min_amt),
                    "max_discount_amount": Decimal(max_disc) if max_disc else None,
                    "usage_limit": 500,
                    "valid_from": now - timedelta(days=2),
                    "valid_until": now + timedelta(days=90),
                    "is_active": True,
                },
            )

        # 5. Reviews
        review_specs = [
            ("NF-DE-001", customers[0], 5, "Super fresh tomatoes!", "Arrived firm, juicy, and smelled like real farm tomatoes. Way better than supermarket stock."),
            ("NF-DE-001", customers[1], 5, "Great value", "Zero bruised pieces and delivered in 45 minutes. My weekly staple now."),
            ("NF-LF-001", customers[2], 5, "Crisp organic palak", "Clean leaves, no mud, stayed fresh in the fridge for 4 whole days."),
            ("NF-OR-001", customers[3], 4, "Lovely broccoli", "Tight green florets and very fresh. Slightly small piece but great taste."),
            ("NF-RT-001", customers[0], 5, "Sweet Ooty carrots", "Kids loved eating them raw! Will reorder every week."),
            ("NF-FR-001", customers[1], 5, "Naturally sweet", "Genuine Yelakki flavour, not artificially ripened."),
            ("NF-SE-001", customers[2], 4, "Vibrant peppers", "Great combo pack for pasta nights and salads."),
            ("NF-RT-003", customers[3], 5, "Clean graded onions", "Every onion was firm and fresh with no soft spots."),
        ]
        for sku, user, rating, title, comment in review_specs:
            Review.objects.get_or_create(
                product=product_map[sku],
                user=user,
                defaults={
                    "rating": rating,
                    "title": title,
                    "comment": comment,
                    "is_verified_purchase": True,
                },
            )

        # 6. Wishlist item for demo customer
        WishlistItem.objects.get_or_create(user=demo_customer, product=product_map["NF-OR-001"])
        WishlistItem.objects.get_or_create(user=demo_customer, product=product_map["NF-FR-001"])

        # 7. Historical Orders for analytics charts & order tracking demo
        if Order.objects.count() == 0:
            order_plans = [
                (0, 10, "delivered", "razorpay", "paid", [("NF-DE-001", 2), ("NF-RT-003", 2), ("NF-LF-001", 2)]),
                (1, 8, "delivered", "cod", "paid", [("NF-OR-001", 2), ("NF-FR-002", 1), ("NF-SE-001", 1)]),
                (2, 6, "delivered", "razorpay", "paid", [("NF-RT-001", 3), ("NF-RT-002", 2), ("NF-DE-002", 2)]),
                (3, 5, "delivered", "razorpay", "paid", [("NF-FR-001", 2), ("NF-FR-003", 2), ("NF-OR-002", 1)]),
                (0, 3, "delivered", "cod", "paid", [("NF-SE-002", 3), ("NF-DE-001", 3), ("NF-LF-002", 3)]),
                (1, 2, "out_for_delivery", "razorpay", "paid", [("NF-OR-001", 2), ("NF-RT-001", 2), ("NF-FR-001", 1)]),
                (0, 1, "preparing", "razorpay", "paid", [("NF-DE-001", 2), ("NF-SE-001", 1), ("NF-LF-001", 2)]),
                (2, 0, "order_confirmed", "cod", "pending", [("NF-RT-002", 3), ("NF-RT-003", 2), ("NF-FR-003", 1)]),
                (3, 0, "order_placed", "cod", "pending", [("NF-OR-002", 2), ("NF-LF-003", 1)]),
            ]
            for idx, (cust_i, days_ago, st, pm, ps, items) in enumerate(order_plans):
                u = customers[cust_i]
                ts = now - timedelta(days=days_ago, hours=idx % 5)
                subtotal = sum(product_map[sku].price * qty for sku, qty in items)
                delivery = Decimal("0.00") if subtotal >= Decimal("499") else Decimal("39.00")
                total = subtotal + delivery
                order = Order.objects.create(
                    order_number=f"NF-SEED-{1001 + idx}",
                    user=u,
                    customer_name=u.full_name,
                    mobile_number=u.phone,
                    email=u.email,
                    delivery_address=f"No. {14 + idx * 7}, 4th Cross, {u.preferred_location}",
                    city="Bengaluru",
                    state="Karnataka",
                    pin_code="560038",
                    status=st,
                    payment_method=pm,
                    payment_status=ps,
                    subtotal=subtotal,
                    delivery_charge=delivery,
                    total_amount=total,
                    estimated_delivery=ts + timedelta(hours=1),
                )
                Order.objects.filter(pk=order.pk).update(created_at=ts)
                for sku, qty in items:
                    pr = product_map[sku]
                    OrderItem.objects.create(
                        order=order,
                        product=pr,
                        product_name=pr.name,
                        product_image=pr.image.url if pr.image else "",
                        unit=pr.unit,
                        unit_price=pr.price,
                        quantity=qty,
                        line_total=pr.price * qty,
                    )
                flow = ["order_placed", "order_confirmed", "preparing", "out_for_delivery", "delivered"]
                reached = flow.index(st) if st in flow else 0
                for step_i, step_st in enumerate(flow[: reached + 1]):
                    OrderStatusHistory.objects.create(
                        order=order,
                        status=step_st,
                        note=f"Status updated to {step_st.replace('_', ' ').title()}",
                        updated_by=admin_user,
                    )
                Payment.objects.create(
                    order=order,
                    user=u,
                    payment_method=pm,
                    payment_channel="upi" if pm == "razorpay" else "cod",
                    provider_order_id=f"order_seed_{1001 + idx}" if pm == "razorpay" else "",
                    provider_payment_id=f"pay_seed_{1001 + idx}" if ps == "paid" and pm == "razorpay" else "",
                    amount=total,
                    status=ps,
                    is_sandbox=True,
                )

        self.stdout.write(
            self.style.SUCCESS(
                f"Seed complete! Categories: {Category.objects.count()}, "
                f"Products: {Product.objects.count()}, Users: {User.objects.count()}, "
                f"Orders: {Order.objects.count()}, Coupons: {Coupon.objects.count()}"
            )
        )

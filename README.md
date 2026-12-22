# NAMMA FARMER — Full-Stack Online Vegetable Shopping Platform

> **Fresh Vegetables, Delivered to Your Doorstep.**

NAMMA FARMER is a full-stack Indian online vegetable marketplace inspired by Amazon Fresh, BigBasket, and Blinkit. Built with **React.js, Tailwind CSS, Framer Motion, Django REST Framework, JWT Authentication, PostgreSQL, and Razorpay**.

---

## Features

### Customer Storefront
- **Modern Framer-Inspired UI**: Fresh green (`#228B22`), light mint (`#F5FAF2`), white surfaces, warm orange (`#FF9800`) accents, smooth Framer Motion transitions, and responsive layouts.
- **Home Page**: Sticky glass navbar with location selector, live search dropdown, hero section, value pillars, shop by category, popular vegetables, weekend discount banner, today's special offers, best sellers, testimonials, newsletter signup, and footer.
- **Product Catalog & Filtering**: Search by name/description, filter by category, max price slider, organic, in-stock, special offers, and best sellers; sort by popularity, price (low/high), rating, or newest.
- **Product Detail Page**: High-res produce photography, farm origin, storage tips, live stock status, quantity selector, Add to Cart, Buy Now, wishlist toggle, customer reviews & ratings submission, and related products.
- **Shopping Cart & Slide-over Drawer**: Guest cart stored in `localStorage` that automatically syncs into PostgreSQL/Django upon login. Free delivery progress bar (free above ₹499), live coupon validation (`FRESH15`, `NAMMA50`, `ORGANIC20`), and automatic bill calculation.
- **Secure Checkout & Razorpay**: Saved address picker, delivery slot selection, Cash on Delivery (COD), and Razorpay online payment integration (UPI, Cards, Net Banking) with server-side HMAC-SHA256 verification.
- **Order Tracking Timeline**: Visual 6-step tracking timeline (`Order Placed → Order Confirmed → Preparing Your Order → Out for Delivery → Delivered` + `Cancelled` with automatic stock restore).
- **Customer Account**: Profile management, order history, live tracking, saved addresses CRUD, wishlist, and forgot/reset password flow.

### Admin Dashboard (`/admin`)
- Role-protected management console with live **Recharts** visualizations:
  - KPI Overview (total sales, today's sales, orders, customers, active products, low-stock alerts)
  - 14-day sales revenue area chart, order status donut chart, category sales bar chart
  - Full **Product CRUD** with real image uploads
  - **Category** management
  - **Order** management & live delivery status updates
  - **Inventory** management with quick restock/adjust controls & low-stock alerts
  - **Customer** list with spend & order counts
  - **Coupon** creation & deletion
  - **Payment Records** ledger

---

## Project Structure

```text
NAMMA FARMER/
├── backend/
│   ├── accounts/       # Custom User, JWT auth, Addresses, Wishlist, Reset codes
│   ├── categories/     # Product categories CRUD
│   ├── products/       # Vegetables CRUD, filters, search, seed_data command
│   ├── inventory/      # Stock tracking, signals, low-stock alerts, audit log
│   ├── cart/           # Server-side shopping cart & price calculations
│   ├── coupons/        # Discount coupon rules & validation
│   ├── orders/         # Atomic checkout, tracking timeline, admin analytics API
│   ├── payments/       # Razorpay order creation, signature verification, records
│   ├── reviews/        # Verified ratings & reviews with auto-aggregation
│   ├── config/         # Settings, URLs, WSGI/ASGI, OpenAPI Swagger docs
│   ├── manage.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── assets/     # Hero photography
│   │   ├── components/ # BrandLogo, ProductCard, Modal, OrderStatusTimeline
│   │   ├── context/    # AuthContext, CartContext, ToastContext
│   │   ├── hooks/      # Reusable hooks (useDebounce)
│   │   ├── layouts/    # StoreLayout (Navbar/Cart Drawer/Footer), AdminLayout
│   │   ├── pages/      # Home, Products, ProductDetail, Cart, Checkout, Account, TrackOrder, Auth, Admin
│   │   └── services/   # Axios JWT refresh interceptor & API endpoints
│   ├── package.json
│   └── vite.config.js
├── docker-compose.yml  # PostgreSQL 16 service
├── .env.example
├── .gitignore
└── README.md
```

---

## Demo Credentials (from Seed Data)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@nammafarmer.in` | `admin123` |
| **Customer** | `arjun@example.com` | `fresh123` |

Active sample coupons: **`FRESH15`** (15% off ≥ ₹299), **`NAMMA50`** (₹50 off ≥ ₹399), **`ORGANIC20`** (20% off ≥ ₹599).

---

## Quick Start (Installation & Running)

### 1. Start PostgreSQL (Recommended)
Using Docker:
```bash
docker compose up -d db
```
Then copy `.env.example` to `backend/.env`, set `USE_SQLITE=False`, and confirm `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`.

*(Note: For quick local evaluation without PostgreSQL installed, `backend/.env` defaults to `USE_SQLITE=True` and switches seamlessly to PostgreSQL once `USE_SQLITE=False`.)*

### 2. Backend Setup (Django REST API)
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
python manage.py migrate
python manage.py seed_data
python manage.py runserver 8000
```
- API Base URL: `http://127.0.0.1:8000/api/`
- Interactive Swagger Docs: `http://127.0.0.1:8000/api/docs/`
- Django Admin: `http://127.0.0.1:8000/admin/`

### 3. Frontend Setup (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
- App URL: `http://localhost:5173`

---

## Razorpay Integration

Add your test/live keys to `backend/.env` (never commit secret keys!):
```env
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxx
RAZORPAY_KEY_SECRET=your_secret_here
```
- When keys are present, `/api/payments/razorpay/create-order/` creates a real Razorpay order and `/api/payments/razorpay/verify/` performs HMAC-SHA256 signature verification.
- When keys are unset, the backend automatically switches to a clearly labeled **Razorpay Test Sandbox** mode so checkout and order verification can be tested end-to-end safely.

---

## Running Tests

```bash
cd backend
.\.venv\Scripts\python.exe manage.py test tests_api
```

Production frontend build:
```bash
cd frontend
npm run build
```

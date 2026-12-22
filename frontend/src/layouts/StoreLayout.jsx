import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ChevronDown,
  Heart,
  LayoutDashboard,
  Leaf,
  LogOut,
  MapPin,
  Menu,
  Minus,
  Package,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
  User,
  X,
} from 'lucide-react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import BrandLogo from '../components/BrandLogo'
import Modal from '../components/Modal'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { formatCurrency, getImageUrl } from '../services/api'
import { productAPI } from '../services/endpoints'

const LOCATIONS = [
  'Indiranagar, Bengaluru',
  'Koramangala, Bengaluru',
  'Jayanagar, Bengaluru',
  'HSR Layout, Bengaluru',
  'Whitefield, Bengaluru',
  'Malleswaram, Bengaluru',
  'MG Road, Mysuru',
  'Anna Nagar, Chennai',
]

export default function StoreLayout() {
  const { user, isAuthenticated, isAdmin, location, setLocation, wishlistIds, logout } = useAuth()
  const { cart, cartOpen, setCartOpen, updateQuantity, removeItem } = useCart()
  const navigate = useNavigate()
  const routeLoc = useLocation()

  const [searchTerm, setSearchTerm] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searchOpen, setSearchOpen] = useState(false)
  const [locModalOpen, setLocModalOpen] = useState(false)
  const [customLoc, setCustomLoc] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const searchRef = useRef(null)

  useEffect(() => {
    setMenuOpen(false)
    setUserMenuOpen(false)
    setSearchOpen(false)
  }, [routeLoc.pathname])

  useEffect(() => {
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  useEffect(() => {
    if (!searchTerm.trim() || searchTerm.trim().length < 2) {
      setSearchResults([])
      return
    }
    const timer = setTimeout(async () => {
      try {
        const res = await productAPI.list({ search: searchTerm.trim(), page_size: 6 })
        setSearchResults(res.data.results || res.data || [])
        setSearchOpen(true)
      } catch {
        setSearchResults([])
      }
    }, 240)
    return () => clearTimeout(timer)
  }, [searchTerm])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (searchTerm.trim()) {
      setSearchOpen(false)
      navigate(`/products?search=${encodeURIComponent(searchTerm.trim())}`)
    }
  }

  const subtotal = Number(cart.subtotal || 0)
  const threshold = Number(cart.free_delivery_threshold || 499)
  const remaining = Math.max(threshold - subtotal, 0)
  const freePct = Math.min((subtotal / threshold) * 100, 100)

  return (
    <div className="min-h-screen flex flex-col bg-[#F5FAF2]">
      {/* Announcement Strip */}
      <div className="bg-[#165e16] text-emerald-50 text-xs font-medium py-2 px-4 text-center">
        <span>
          Farm-fresh delivery in <strong>45 mins</strong> • Free delivery on orders above{' '}
          <strong>₹499</strong> • Use code{' '}
          <span className="rounded bg-[#FF9800] px-1.5 py-0.5 font-bold text-white ml-0.5">
            FRESH15
          </span>{' '}
          for 15% OFF
        </span>
      </div>

      {/* Main Sticky Navbar */}
      <header className="sticky top-0 z-40 nf-glass border-b border-emerald-900/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-18 items-center justify-between gap-3">
            {/* Left: Logo + Location */}
            <div className="flex items-center gap-4 shrink-0">
              <Link to="/" className="shrink-0">
                <BrandLogo />
              </Link>
              <button
                type="button"
                onClick={() => setLocModalOpen(true)}
                className="hidden lg:flex items-center gap-1.5 rounded-2xl border border-emerald-900/10 bg-white/80 px-3 py-2 text-left hover:border-[#228B22]/40 transition"
              >
                <MapPin className="h-4 w-4 text-[#FF9800] shrink-0" />
                <div className="leading-tight">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#228B22]">
                    Deliver to
                  </div>
                  <div className="flex items-center gap-1 text-xs font-bold text-[#172817] max-w-[140px] truncate">
                    <span className="truncate">{location}</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-gray-500" />
                  </div>
                </div>
              </button>
            </div>

            {/* Center: Search */}
            <div ref={searchRef} className="hidden md:block flex-1 max-w-xl relative">
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onFocus={() => searchResults.length > 0 && setSearchOpen(true)}
                  placeholder="Search fresh tomatoes, spinach, organic broccoli..."
                  className="w-full rounded-2xl border border-emerald-900/12 bg-white py-2.5 pl-10 pr-4 text-sm text-[#172817] placeholder:text-gray-400 focus:border-[#228B22] focus:outline-none focus:ring-4 focus:ring-[#228B22]/10 transition"
                />
              </form>
              <AnimatePresence>
                {searchOpen && searchResults.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    className="absolute left-0 right-0 top-full mt-2 rounded-2xl bg-white border border-emerald-900/10 shadow-2xl overflow-hidden z-50"
                  >
                    {searchResults.map((p) => (
                      <Link
                        key={p.id}
                        to={`/products/${p.slug}`}
                        className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#F5FAF2] transition border-b border-gray-50 last:border-0"
                      >
                        <img
                          src={getImageUrl(p.image)}
                          alt={p.name}
                          className="h-10 w-10 rounded-xl object-cover bg-[#F5FAF2]"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-bold text-[#172817] truncate">{p.name}</div>
                          <div className="text-xs text-gray-500">
                            {p.category_name} • {p.unit}
                          </div>
                        </div>
                        <div className="text-sm font-extrabold text-[#228B22]">
                          {formatCurrency(p.price)}
                        </div>
                      </Link>
                    ))}
                    <button
                      type="button"
                      onClick={handleSearchSubmit}
                      className="w-full py-2.5 text-center text-xs font-bold text-[#228B22] bg-[#F5FAF2] hover:bg-emerald-100 transition"
                    >
                      View all results for "{searchTerm}"
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2 sm:gap-2.5">
              <Link
                to="/products"
                className="hidden xl:inline-flex items-center rounded-xl px-3 py-2 text-sm font-semibold text-[#172817] hover:bg-emerald-50 hover:text-[#228B22] transition"
              >
                Shop All
              </Link>

              {isAdmin && (
                <Link
                  to="/admin"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#172817] px-3 py-2 text-xs font-bold text-white hover:bg-[#228B22] transition"
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  Admin
                </Link>
              )}

              <Link
                to="/account?tab=wishlist"
                aria-label="Wishlist"
                className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-white border border-emerald-900/10 text-[#172817] hover:border-[#228B22]/40 hover:text-rose-500 transition"
              >
                <Heart className="h-4.5 w-4.5" />
                {wishlistIds.size > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {wishlistIds.size}
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="relative flex items-center gap-2 rounded-2xl bg-[#228B22] px-3.5 py-2.5 text-sm font-bold text-white shadow-md shadow-[#228B22]/25 hover:bg-[#165e16] transition"
              >
                <ShoppingCart className="h-4.5 w-4.5" />
                <span className="hidden sm:inline">Cart</span>
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FF9800] px-1.5 text-[11px] font-extrabold text-white">
                  {cart.total_items || 0}
                </span>
              </button>

              {isAuthenticated ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((v) => !v)}
                    className="flex items-center gap-2 rounded-2xl border border-emerald-900/10 bg-white px-2.5 py-2 text-sm font-bold text-[#172817] hover:border-[#228B22]/40 transition"
                  >
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#e7f4e4] text-xs font-extrabold text-[#165e16]">
                      {user?.full_name?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                    <span className="hidden lg:inline max-w-[90px] truncate">
                      {user?.full_name?.split(' ')[0]}
                    </span>
                  </button>
                  <AnimatePresence>
                    {userMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4 }}
                        className="absolute right-0 top-full mt-2 w-56 rounded-2xl bg-white border border-emerald-900/10 shadow-2xl overflow-hidden py-1.5 z-50"
                      >
                        <div className="px-4 py-2 border-b border-gray-100">
                          <p className="text-sm font-bold text-[#172817] truncate">{user?.full_name}</p>
                          <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                        </div>
                        <Link
                          to="/account"
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-[#F5FAF2] hover:text-[#228B22]"
                        >
                          <User className="h-4 w-4" /> My Account
                        </Link>
                        <Link
                          to="/account?tab=orders"
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-[#F5FAF2] hover:text-[#228B22]"
                        >
                          <Package className="h-4 w-4" /> My Orders
                        </Link>
                        {isAdmin && (
                          <Link
                            to="/admin"
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-bold text-[#165e16] hover:bg-[#F5FAF2]"
                          >
                            <LayoutDashboard className="h-4 w-4" /> Admin Dashboard
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={logout}
                          className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 border-t border-gray-100 mt-1"
                        >
                          <LogOut className="h-4 w-4" /> Sign Out
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <Link
                  to="/login"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-2xl border border-emerald-900/15 bg-white px-4 py-2.5 text-sm font-bold text-[#172817] hover:border-[#228B22] hover:text-[#228B22] transition"
                >
                  <User className="h-4 w-4" />
                  Login
                </Link>
              )}

              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Toggle mobile menu"
                className="md:hidden flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-900/10 bg-white text-[#172817]"
              >
                {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Search + Menu */}
          <div className="md:hidden pb-3">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search vegetables..."
                className="w-full rounded-2xl border border-emerald-900/12 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#228B22] focus:outline-none"
              />
            </form>
          </div>

          <AnimatePresence>
            {menuOpen && (
              <motion.nav
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="md:hidden overflow-hidden border-t border-emerald-900/10 py-3 space-y-1.5"
              >
                <button
                  type="button"
                  onClick={() => setLocModalOpen(true)}
                  className="w-full flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-[#172817]"
                >
                  <MapPin className="h-4 w-4 text-[#FF9800]" />
                  {location}
                </button>
                <Link to="/products" className="block rounded-xl px-3 py-2 text-sm font-semibold hover:bg-emerald-50">
                  All Vegetables
                </Link>
                <Link to="/products?organic=true" className="block rounded-xl px-3 py-2 text-sm font-semibold hover:bg-emerald-50">
                  Organic Harvest
                </Link>
                <Link to="/track-order" className="block rounded-xl px-3 py-2 text-sm font-semibold hover:bg-emerald-50">
                  Track Order
                </Link>
                {!isAuthenticated && (
                  <Link to="/login" className="block rounded-xl bg-[#228B22] px-3 py-2 text-center text-sm font-bold text-white">
                    Login / Register
                  </Link>
                )}
              </motion.nav>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="mt-16 bg-[#133313] text-emerald-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
            <div>
              <BrandLogo dark />
              <p className="mt-4 text-sm text-emerald-100/80 leading-relaxed">
                Fresh Vegetables, Delivered to Your Doorstep. Partnering directly with Indian
                farmers to bring pesticide-checked, crisp produce straight to your kitchen.
              </p>
            </div>
            <div>
              <h4 className="font-bold text-white mb-4">Quick Links</h4>
              <ul className="space-y-2.5 text-sm text-emerald-100/80">
                <li><Link to="/" className="hover:text-[#FF9800] transition">Home</Link></li>
                <li><Link to="/products" className="hover:text-[#FF9800] transition">All Vegetables</Link></li>
                <li><Link to="/products?special_offer=true" className="hover:text-[#FF9800] transition">Today's Offers</Link></li>
                <li><Link to="/track-order" className="hover:text-[#FF9800] transition">Track Order</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-white mb-4">Categories</h4>
              <ul className="space-y-2.5 text-sm text-emerald-100/80">
                <li><Link to="/products?category=leafy-vegetables" className="hover:text-[#FF9800] transition">Leafy Vegetables</Link></li>
                <li><Link to="/products?category=root-vegetables" className="hover:text-[#FF9800] transition">Root Vegetables</Link></li>
                <li><Link to="/products?category=fresh-fruits" className="hover:text-[#FF9800] transition">Fresh Fruits</Link></li>
                <li><Link to="/products?category=organic-vegetables" className="hover:text-[#FF9800] transition">Organic Vegetables</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-white mb-4">Customer Care</h4>
              <ul className="space-y-2.5 text-sm text-emerald-100/80">
                <li>Delivering daily: 6:00 AM – 10:30 PM</li>
                <li>Support: care@nammafarmer.in</li>
                <li>Helpline: +91 80 4567 8900</li>
                <li className="pt-1 flex items-center gap-2 text-xs text-emerald-300">
                  <Leaf className="h-4 w-4" /> 100% Freshness Guarantee
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-emerald-200/70">
            <p>© {new Date().getFullYear()} NAMMA FARMER. All rights reserved.</p>
            <p>Payments secured via Razorpay (UPI, Cards, Net Banking) & Cash on Delivery</p>
          </div>
        </div>
      </footer>

      {/* Slide-over Shopping Cart Drawer */}
      <AnimatePresence>
        {cartOpen && (
          <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Cart">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCartOpen(false)}
              className="absolute inset-0 bg-[#0d1f0d]/45 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-emerald-900/10 px-5 py-4">
                <div>
                  <h3 className="text-lg font-extrabold text-[#172817]">Your Fresh Cart</h3>
                  <p className="text-xs text-gray-500">{cart.total_items || 0} items selected</p>
                </div>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  className="rounded-full p-2 text-gray-500 hover:bg-emerald-50 hover:text-[#228B22]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Free Delivery Bar */}
              <div className="bg-[#F5FAF2] px-5 py-3 border-b border-emerald-900/10">
                <p className="text-xs font-semibold text-[#165e16]">
                  {remaining > 0
                    ? `Add ${formatCurrency(remaining)} more to unlock FREE delivery!`
                    : 'Yay! You unlocked FREE doorstep delivery!'}
                </p>
                <div className="mt-2 h-2 w-full rounded-full bg-emerald-200/70 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#228B22] to-[#FF9800] transition-all duration-300"
                    style={{ width: `${freePct}%` }}
                  />
                </div>
              </div>

              {/* Items */}
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
                {cart.items?.length > 0 ? (
                  cart.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 rounded-2xl border border-emerald-900/8 bg-white p-3 shadow-xs"
                    >
                      <img
                        src={getImageUrl(item.product.image)}
                        alt={item.product.name}
                        className="h-16 w-16 rounded-xl object-cover bg-[#F5FAF2] shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <Link
                          to={`/products/${item.product.slug}`}
                          onClick={() => setCartOpen(false)}
                          className="text-sm font-bold text-[#172817] truncate block hover:text-[#228B22]"
                        >
                          {item.product.name}
                        </Link>
                        <p className="text-xs text-gray-500">{item.product.unit}</p>
                        <div className="mt-1.5 flex items-center justify-between">
                          <span className="text-sm font-extrabold text-[#228B22]">
                            {formatCurrency(item.line_total)}
                          </span>
                          <div className="flex items-center gap-1.5 rounded-xl bg-[#F5FAF2] border border-emerald-900/10 px-1.5 py-0.5">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              className="p-1 text-[#165e16] hover:bg-emerald-100 rounded-lg"
                              aria-label="Decrease"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-5 text-center text-xs font-bold">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              className="p-1 text-[#165e16] hover:bg-emerald-100 rounded-lg"
                              aria-label="Increase"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="p-1.5 text-gray-400 hover:text-red-500"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-[#F5FAF2] text-[#228B22]/50">
                      <ShoppingCart className="h-10 w-10" />
                    </div>
                    <h4 className="mt-4 font-bold text-[#172817]">Your cart is empty</h4>
                    <p className="mt-1 text-sm text-gray-500 max-w-xs">
                      Add crisp greens, seasonal veggies, and sweet fruits harvested today.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCartOpen(false)
                        navigate('/products')
                      }}
                      className="mt-5 rounded-2xl bg-[#228B22] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#165e16]"
                    >
                      Explore Vegetables
                    </button>
                  </div>
                )}
              </div>

              {cart.items?.length > 0 && (
                <div className="border-t border-emerald-900/10 bg-[#F5FAF2] p-5 space-y-3">
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between text-gray-600">
                      <span>Subtotal</span>
                      <span className="font-semibold text-[#172817]">{formatCurrency(cart.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Delivery</span>
                      <span className="font-semibold text-[#228B22]">
                        {Number(cart.delivery_charge) === 0 ? 'FREE' : formatCurrency(cart.delivery_charge)}
                      </span>
                    </div>
                    <div className="flex justify-between text-base font-extrabold text-[#172817] pt-2 border-t border-emerald-900/10">
                      <span>Total</span>
                      <span>{formatCurrency(cart.total_amount)}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setCartOpen(false)
                        navigate('/cart')
                      }}
                      className="rounded-2xl border border-[#228B22] bg-white py-3 text-sm font-bold text-[#228B22] hover:bg-emerald-50 transition"
                    >
                      View Cart
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCartOpen(false)
                        navigate('/checkout')
                      }}
                      className="rounded-2xl bg-[#228B22] py-3 text-sm font-bold text-white shadow-md shadow-[#228B22]/25 hover:bg-[#165e16] transition"
                    >
                      Checkout
                    </button>
                  </div>
                </div>
              )}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Location Selector Modal */}
      <Modal
        open={locModalOpen}
        onClose={() => setLocModalOpen(false)}
        title="Select Delivery Location"
      >
        <p className="text-sm text-gray-600 mb-4">
          Choose your neighbourhood to see accurate delivery estimates and farm hub stock.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-5">
          {LOCATIONS.map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => {
                setLocation(loc)
                setLocModalOpen(false)
              }}
              className={`flex items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-left text-sm font-semibold transition ${
                location === loc
                  ? 'border-[#228B22] bg-[#e7f4e4] text-[#165e16]'
                  : 'border-emerald-900/10 bg-white text-gray-700 hover:border-[#228B22]/40'
              }`}
            >
              <MapPin className="h-4 w-4 text-[#FF9800] shrink-0" />
              <span className="truncate">{loc}</span>
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (customLoc.trim()) {
              setLocation(customLoc.trim())
              setCustomLoc('')
              setLocModalOpen(false)
            }
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={customLoc}
            onChange={(e) => setCustomLoc(e.target.value)}
            placeholder="Or enter your area / PIN code"
            className="flex-1 rounded-2xl border border-emerald-900/15 px-4 py-2.5 text-sm focus:border-[#228B22] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-2xl bg-[#228B22] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#165e16]"
          >
            Save
          </button>
        </form>
      </Modal>
    </div>
  )
}

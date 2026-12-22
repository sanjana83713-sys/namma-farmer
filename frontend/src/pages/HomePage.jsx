import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Apple,
  ArrowRight,
  BadgePercent,
  Carrot,
  Clock,
  Leaf,
  Quote,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
  Sprout,
  Star,
  Sun,
  Truck,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import heroImg from '../assets/hero-vegetables.jpg'
import ProductCard from '../components/ProductCard'
import { useToast } from '../context/ToastContext'
import { getImageUrl } from '../services/api'
import { categoryAPI, productAPI } from '../services/endpoints'

const ICON_MAP = {
  Leaf,
  Carrot,
  Apple,
  Sprout,
  Sun,
  ShoppingBasket,
}

const TESTIMONIALS = [
  {
    name: 'Ananya Krishnan',
    city: 'Indiranagar, Bengaluru',
    rating: 5,
    quote:
      'Finally a vegetable app where the palak arrives crisp and mud-free every single morning. My family switched completely from supermarkets!',
  },
  {
    name: 'Rohit Deshmukh',
    city: 'Koramangala, Bengaluru',
    rating: 5,
    quote:
      'The delivery timeline is super transparent and prices are fairer than Blinkit. Love the organic broccoli and Ooty carrots combo.',
  },
  {
    name: 'Divya Subramanian',
    city: 'Jayanagar, Bengaluru',
    rating: 5,
    quote:
      'Zero bruised tomatoes, gorgeous packaging, and fast 45-minute delivery. Namma Farmer truly feels farm-to-kitchen.',
  },
]

export default function HomePage() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [categories, setCategories] = useState([])
  const [popular, setPopular] = useState([])
  const [bestSellers, setBestSellers] = useState([])
  const [offers, setOffers] = useState([])
  const [loading, setLoading] = useState(true)
  const [newsletterEmail, setNewsletterEmail] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [catRes, popRes, bestRes, offerRes] = await Promise.all([
          categoryAPI.list(),
          productAPI.list({ ordering: '-popularity_score', page_size: 8 }),
          productAPI.list({ best_seller: true, page_size: 4 }),
          productAPI.list({ special_offer: true, page_size: 4 }),
        ])
        if (!active) return
        setCategories(catRes.data.results || catRes.data || [])
        setPopular(popRes.data.results || popRes.data || [])
        setBestSellers(bestRes.data.results || bestRes.data || [])
        setOffers(offerRes.data.results || offerRes.data || [])
      } catch {
        // handled silently
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  const handleNewsletter = (e) => {
    e.preventDefault()
    if (!newsletterEmail.trim()) return
    showToast(`Subscribed ${newsletterEmail}! Watch your inbox for weekly harvest deals.`)
    setNewsletterEmail('')
  }

  return (
    <div className="space-y-16 sm:space-y-20 pb-8">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#eef8ea] via-[#F5FAF2] to-[#e2f2dc]">
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#228B22]/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-[#FF9800]/10 blur-3xl" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 lg:py-18">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="lg:col-span-6 space-y-6"
            >
              <span className="inline-flex items-center gap-2 rounded-full bg-white/90 border border-[#228B22]/20 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#228B22] shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-[#FF9800]" />
                Harvested Fresh Daily • Delivered in 45 Mins
              </span>

              <h1
                className="text-4xl sm:text-5xl lg:text-[3.45rem] font-bold leading-[1.08] tracking-tight text-[#123012]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Freshness Delivered to Your{' '}
                <span className="text-[#228B22] italic">Doorstep</span>
              </h1>

              <p className="text-base sm:text-lg text-[#374151] leading-relaxed max-w-xl">
                Shop fresh, healthy and affordable vegetables from Namma Farmer. Quality you can
                trust, freshness you can taste.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#228B22] px-7 py-3.5 text-sm font-bold text-white shadow-xl shadow-[#228B22]/30 hover:bg-[#165e16] hover:-translate-y-0.5 transition"
                >
                  Shop Now
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/products?organic=true"
                  className="inline-flex items-center gap-2 rounded-2xl border-2 border-[#228B22]/25 bg-white px-7 py-3.5 text-sm font-bold text-[#165e16] hover:border-[#228B22] hover:bg-emerald-50 transition"
                >
                  Explore Vegetables
                </Link>
              </div>

              {/* Trust metrics */}
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-emerald-900/10 max-w-md">
                <div>
                  <div className="text-2xl font-extrabold text-[#123012]">45m</div>
                  <div className="text-xs font-medium text-gray-600">Avg. Delivery</div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-[#228B22]">120+</div>
                  <div className="text-xs font-medium text-gray-600">Local Farms</div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-[#FF9800]">4.9★</div>
                  <div className="text-xs font-medium text-gray-600">Customer Rating</div>
                </div>
              </div>
            </motion.div>

            {/* Hero Image */}
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.1 }}
              className="lg:col-span-6 relative"
            >
              <div className="relative rounded-[2.25rem] overflow-hidden shadow-2xl shadow-emerald-950/15 border-4 border-white bg-white">
                <img
                  src={heroImg}
                  alt="Fresh vibrant Indian vegetables in a woven basket"
                  className="w-full h-[360px] sm:h-[440px] object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
              </div>

              {/* Floating badge 1 */}
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
                className="hidden sm:flex absolute -left-5 bottom-8 items-center gap-3 rounded-2xl bg-white/95 backdrop-blur px-4 py-3 shadow-xl border border-emerald-900/10"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e7f4e4] text-[#228B22]">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-[#172817]">100% Farm Fresh</p>
                  <p className="text-[11px] text-gray-500">Quality checked daily</p>
                </div>
              </motion.div>

              {/* Floating badge 2 */}
              <motion.div
                animate={{ y: [0, 6, 0] }}
                transition={{ repeat: Infinity, duration: 4.5, ease: 'easeInOut' }}
                className="hidden sm:flex absolute -right-4 top-8 items-center gap-2.5 rounded-2xl bg-[#FF9800] px-4 py-2.5 text-white shadow-xl"
              >
                <BadgePercent className="h-5 w-5" />
                <div className="leading-tight">
                  <p className="text-xs font-extrabold">Save 15% Today</p>
                  <p className="text-[10px] font-medium opacity-90">Code: FRESH15</p>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Value Pillars */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: Leaf, title: 'Direct from Farms', desc: 'Harvested at dawn from Kolar, Hoskote & Ooty growers.' },
            { icon: Truck, title: '45-Min Delivery', desc: 'Temperature-safe crates straight to your doorstep.' },
            { icon: ShieldCheck, title: 'Zero Compromise', desc: 'Triple-checked freshness or instant replacement.' },
            { icon: Clock, title: 'Fair Daily Prices', desc: 'Affordable market rates with zero hidden fees.' },
          ].map((f) => {
            const Icon = f.icon
            return (
              <div
                key={f.title}
                className="flex items-start gap-3.5 rounded-3xl bg-white p-5 border border-emerald-900/8 nf-card-shadow"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#e7f4e4] text-[#228B22]">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#172817]">{f.title}</h3>
                  <p className="text-xs text-gray-500 mt-1 leading-relaxed">{f.desc}</p>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* SHOP BY CATEGORY */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#228B22]">
              Fresh Categories
            </p>
            <h2
              className="text-2xl sm:text-3xl font-bold text-[#123012] mt-1"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Shop by Category
            </h2>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1 text-sm font-bold text-[#228B22] hover:underline shrink-0"
          >
            View All <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.map((cat, idx) => {
            const Icon = ICON_MAP[cat.icon_name] || Leaf
            return (
              <motion.button
                key={cat.id}
                type="button"
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.05 }}
                onClick={() => navigate(`/products?category=${cat.slug}`)}
                className="group flex flex-col items-center rounded-3xl bg-white p-3.5 border border-emerald-900/8 nf-card-shadow nf-card-hover text-center"
              >
                <div className="w-full aspect-square rounded-2xl overflow-hidden bg-[#F5FAF2] flex items-center justify-center">
                  {cat.image ? (
                    <img
                      src={getImageUrl(cat.image)}
                      alt={cat.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-108"
                    />
                  ) : (
                    <Icon className="h-10 w-10 text-[#228B22]" />
                  )}
                </div>
                <span className="mt-3 text-sm font-bold text-[#172817] group-hover:text-[#228B22] transition line-clamp-1">
                  {cat.name}
                </span>
                <span className="text-[11px] font-medium text-gray-500 mt-0.5">
                  {cat.product_count || 0} items
                </span>
              </motion.button>
            )
          })}
        </div>
      </section>

      {/* POPULAR VEGETABLES */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#228B22]">
              Customer Favorites
            </p>
            <h2
              className="text-2xl sm:text-3xl font-bold text-[#123012] mt-1"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Popular Vegetables
            </h2>
          </div>
          <Link
            to="/products?ordering=-popularity_score"
            className="inline-flex items-center gap-1 text-sm font-bold text-[#228B22] hover:underline shrink-0"
          >
            See More <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-80 rounded-3xl bg-white/70 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {popular.map((p, idx) => (
              <ProductCard key={p.id} product={p} index={idx} />
            ))}
          </div>
        )}
      </section>

      {/* DISCOUNT BANNER */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-[#145814] via-[#228B22] to-[#1a731a] p-8 sm:p-12 text-white shadow-2xl shadow-emerald-950/15">
          <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-[#FF9800]/25 blur-3xl" />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF9800] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-white">
                <BadgePercent className="h-3.5 w-3.5" /> Weekend Harvest Sale
              </span>
              <h2
                className="mt-4 text-3xl sm:text-4xl font-bold leading-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Up to 25% OFF Organic Baskets + Free Delivery
              </h2>
              <p className="mt-3 text-emerald-100 text-sm sm:text-base">
                Apply coupon <strong className="text-white">ORGANIC20</strong> on orders above ₹599
                or <strong className="text-white">NAMMA50</strong> for flat ₹50 off.
              </p>
            </div>
            <Link
              to="/products?special_offer=true"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-7 py-4 text-sm font-extrabold text-[#165e16] shadow-xl hover:bg-[#FF9800] hover:text-white transition shrink-0"
            >
              Claim Today's Deals <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* TODAY'S SPECIAL OFFERS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#FF9800]">
              Limited Time Picks
            </p>
            <h2
              className="text-2xl sm:text-3xl font-bold text-[#123012] mt-1"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Today's Special Offers
            </h2>
          </div>
          <Link
            to="/products?special_offer=true"
            className="inline-flex items-center gap-1 text-sm font-bold text-[#228B22] hover:underline shrink-0"
          >
            All Offers <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {offers.map((p, idx) => (
            <ProductCard key={p.id} product={p} index={idx} />
          ))}
        </div>
      </section>

      {/* BEST SELLING PRODUCTS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#228B22]">
              Most Reordered
            </p>
            <h2
              className="text-2xl sm:text-3xl font-bold text-[#123012] mt-1"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Best-Selling Products
            </h2>
          </div>
          <Link
            to="/products?best_seller=true"
            className="inline-flex items-center gap-1 text-sm font-bold text-[#228B22] hover:underline shrink-0"
          >
            Shop Best Sellers <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {bestSellers.map((p, idx) => (
            <ProductCard key={p.id} product={p} index={idx} />
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-bold uppercase tracking-widest text-[#228B22]">
            Happy Kitchens
          </p>
          <h2
            className="text-2xl sm:text-3xl font-bold text-[#123012] mt-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Loved by Families Across India
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t, i) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="rounded-3xl bg-white p-6 border border-emerald-900/8 nf-card-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex gap-0.5">
                    {Array.from({ length: t.rating }).map((_, s) => (
                      <Star key={s} className="h-4 w-4 fill-[#FF9800] text-[#FF9800]" />
                    ))}
                  </div>
                  <Quote className="h-6 w-6 text-[#228B22]/25" />
                </div>
                <p className="text-sm text-[#374151] leading-relaxed">"{t.quote}"</p>
              </div>
              <div className="mt-5 pt-4 border-t border-emerald-900/8 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e7f4e4] text-sm font-extrabold text-[#165e16]">
                  {t.name.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-bold text-[#172817]">{t.name}</p>
                  <p className="text-xs text-gray-500">{t.city}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-[2rem] bg-white border border-emerald-900/10 p-8 sm:p-12 nf-card-shadow text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e7f4e4] text-[#228B22]">
            <Leaf className="h-6 w-6" />
          </div>
          <h2
            className="mt-4 text-2xl sm:text-3xl font-bold text-[#123012]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Get Fresh Deals in Your Inbox
          </h2>
          <p className="mt-2 text-sm text-gray-600 max-w-md mx-auto">
            Subscribe for seasonal harvest alerts, healthy recipes, and exclusive subscriber coupons.
          </p>
          <form
            onSubmit={handleNewsletter}
            className="mt-6 flex flex-col sm:flex-row gap-3 max-w-md mx-auto"
          >
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              autoComplete="email"
              className="flex-1 rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-3 text-sm focus:border-[#228B22] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-2xl bg-[#228B22] px-6 py-3 text-sm font-bold text-white hover:bg-[#165e16] transition shadow-md"
            >
              Subscribe
            </button>
          </form>
        </div>
      </section>
    </div>
  )
}

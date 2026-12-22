import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  CheckCircle2,
  Heart,
  Leaf,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  ThermometerSnowflake,
  Truck,
  Zap,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { formatCurrency, getImageUrl } from '../services/api'
import { productAPI, reviewAPI } from '../services/endpoints'

export default function ProductDetailPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated, wishlistIds, toggleWishlist } = useAuth()
  const { addToCart } = useCart()
  const { showToast } = useToast()

  const [product, setProduct] = useState(null)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [qty, setQty] = useState(1)
  const [rating, setRating] = useState(5)
  const [reviewTitle, setReviewTitle] = useState('')
  const [reviewComment, setReviewComment] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadProduct = async () => {
    setLoading(true)
    try {
      const res = await productAPI.detail(slug)
      setProduct(res.data)
      setQty(1)
      const revRes = await reviewAPI.list({ product: res.data.id })
      setReviews(revRes.data.results || revRes.data || [])
    } catch {
      setProduct(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProduct()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [slug])

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    if (!isAuthenticated) {
      showToast('Please log in to submit a review.', 'info')
      navigate('/login')
      return
    }
    setSubmitting(true)
    try {
      await reviewAPI.create({
        product: product.id,
        rating,
        title: reviewTitle,
        comment: reviewComment,
      })
      showToast('Thank you! Your review has been published.')
      setReviewTitle('')
      setReviewComment('')
      await loadProduct()
    } catch (err) {
      showToast(err.response?.data?.detail || 'Could not submit review.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-[440px] rounded-3xl bg-white/70 animate-pulse" />
      </div>
    )
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-[#172817]">Product not found</h2>
        <Link to="/products" className="mt-4 inline-block text-[#228B22] font-bold hover:underline">
          Back to Products
        </Link>
      </div>
    )
  }

  const isWishlisted = wishlistIds.has(product.id)
  const outOfStock = !product.is_in_stock

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-14">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#228B22] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Vegetables
      </Link>

      {/* Main Product Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 bg-white rounded-[2rem] p-6 sm:p-10 border border-emerald-900/8 nf-card-shadow">
        {/* Image */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="lg:col-span-6"
        >
          <div className="relative aspect-square rounded-3xl overflow-hidden bg-[#F5FAF2] border border-emerald-900/8">
            {product.image ? (
              <img
                src={getImageUrl(product.image)}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[#228B22]/30">
                <Leaf className="h-24 w-24" />
              </div>
            )}
            <div className="absolute left-4 top-4 flex flex-col gap-2">
              {product.discount_percentage > 0 && (
                <span className="rounded-full bg-[#FF9800] px-3 py-1 text-xs font-extrabold text-white shadow">
                  {product.discount_percentage}% OFF
                </span>
              )}
              {product.is_organic && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#228B22] px-3 py-1 text-xs font-bold text-white shadow">
                  <Leaf className="h-3.5 w-3.5" /> Certified Organic
                </span>
              )}
            </div>
          </div>
        </motion.div>

        {/* Info */}
        <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
          <div>
            <Link
              to={`/products?category=${product.category_slug}`}
              className="text-xs font-bold uppercase tracking-widest text-[#228B22] hover:underline"
            >
              {product.category_name}
            </Link>
            <h1
              className="mt-2 text-3xl sm:text-4xl font-bold text-[#123012]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {product.name}
            </h1>
            <div className="mt-2.5 flex flex-wrap items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 font-bold text-[#172817] border border-amber-200">
                <Star className="h-4 w-4 fill-[#FF9800] text-[#FF9800]" />
                {Number(product.average_rating).toFixed(1)}
                <span className="text-gray-500 font-medium">({product.review_count} reviews)</span>
              </span>
              <span className="text-gray-500 font-medium">Pack: {product.unit}</span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                  outOfStock
                    ? 'bg-red-50 text-red-700'
                    : 'bg-emerald-50 text-[#228B22]'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {outOfStock ? 'Out of Stock' : `In Stock (${product.stock_quantity} available)`}
              </span>
            </div>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-4xl font-extrabold text-[#123012]">
              {formatCurrency(product.price)}
            </span>
            {Number(product.original_price) > Number(product.price) && (
              <span className="text-lg font-medium text-gray-400 line-through">
                {formatCurrency(product.original_price)}
              </span>
            )}
            <span className="text-xs font-bold text-[#228B22]">Inclusive of all taxes</span>
          </div>

          <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
            {product.description}
          </p>

          {/* Farm Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="flex items-start gap-2.5 rounded-2xl bg-[#F5FAF2] p-3">
              <MapPin className="h-4 w-4 text-[#228B22] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-[#172817]">Farm Origin</p>
                <p className="text-gray-600">{product.origin_farm}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-2xl bg-[#F5FAF2] p-3">
              <ThermometerSnowflake className="h-4 w-4 text-[#228B22] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-[#172817]">Storage Tip</p>
                <p className="text-gray-600">{product.storage_tips}</p>
              </div>
            </div>
          </div>

          {/* Quantity + Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-3 py-2">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#165e16] shadow-xs hover:bg-emerald-50"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center text-base font-extrabold text-[#172817]">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(product.stock_quantity || 1, q + 1))}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#165e16] shadow-xs hover:bg-emerald-50"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => addToCart(product, qty, true)}
              className="flex-1 min-w-[160px] flex items-center justify-center gap-2 rounded-2xl bg-[#228B22] py-3.5 px-6 text-sm font-bold text-white shadow-lg shadow-[#228B22]/25 hover:bg-[#165e16] disabled:opacity-40 transition"
            >
              <ShoppingCart className="h-4 w-4" />
              Add to Cart
            </button>

            <button
              type="button"
              disabled={outOfStock}
              onClick={async () => {
                await addToCart(product, qty, false)
                navigate('/checkout')
              }}
              className="flex items-center justify-center gap-2 rounded-2xl bg-[#FF9800] py-3.5 px-6 text-sm font-bold text-white shadow-lg hover:bg-[#e68900] disabled:opacity-40 transition"
            >
              <Zap className="h-4 w-4" /> Buy Now
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className={`flex h-12 w-12 items-center justify-center rounded-2xl border transition ${
                isWishlisted
                  ? 'border-rose-200 bg-rose-50 text-rose-500'
                  : 'border-emerald-900/15 bg-white text-gray-500 hover:text-rose-500'
              }`}
            >
              <Heart className={`h-5 w-5 ${isWishlisted ? 'fill-current' : ''}`} />
            </button>
          </div>

          <div className="flex flex-wrap gap-5 pt-3 border-t border-emerald-900/10 text-xs font-semibold text-gray-600">
            <span className="flex items-center gap-1.5">
              <Truck className="h-4 w-4 text-[#228B22]" /> Express 45-min delivery
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#228B22]" /> Freshness replacement guarantee
            </span>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 rounded-3xl bg-white p-6 border border-emerald-900/8 nf-card-shadow h-fit">
          <h2 className="text-xl font-bold text-[#172817]">Write a Review</h2>
          <p className="text-xs text-gray-500 mt-1">Share how fresh your order arrived!</p>
          <form onSubmit={handleReviewSubmit} className="mt-5 space-y-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Your Rating
              </label>
              <div className="flex gap-1.5 mt-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1"
                  >
                    <Star
                      className={`h-7 w-7 transition ${
                        star <= rating
                          ? 'fill-[#FF9800] text-[#FF9800]'
                          : 'text-gray-300 hover:text-[#FF9800]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Headline
              </label>
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="e.g., Super crisp and fresh!"
                className="mt-1.5 w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-2.5 text-sm focus:border-[#228B22] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Review
              </label>
              <textarea
                required
                rows={4}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Tell other customers about freshness, taste, and delivery..."
                className="mt-1.5 w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-2.5 text-sm focus:border-[#228B22] focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-2xl bg-[#228B22] py-3 text-sm font-bold text-white hover:bg-[#165e16] disabled:opacity-50 transition"
            >
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-xl font-bold text-[#172817]">
            Customer Reviews ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <div className="rounded-3xl bg-white p-10 text-center border border-emerald-900/8 text-sm text-gray-500">
              No reviews yet. Be the first to review {product.name}!
            </div>
          ) : (
            reviews.map((r) => (
              <div
                key={r.id}
                className="rounded-3xl bg-white p-5 border border-emerald-900/8 nf-card-shadow"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#172817]">{r.user_name}</span>
                      {r.is_verified_purchase && (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-[#228B22]">
                          Verified Buyer
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5 mt-1">
                      {Array.from({ length: r.rating }).map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5 fill-[#FF9800] text-[#FF9800]" />
                      ))}
                    </div>
                  </div>
                  <span className="text-xs text-gray-400">
                    {new Date(r.created_at).toLocaleDateString('en-IN')}
                  </span>
                </div>
                {r.title && <h4 className="mt-3 font-bold text-sm text-[#172817]">{r.title}</h4>}
                <p className="mt-1 text-sm text-gray-600 leading-relaxed">{r.comment}</p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Related Products */}
      {product.related_products?.length > 0 && (
        <div>
          <h2
            className="text-2xl font-bold text-[#123012] mb-6"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            You Might Also Like
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {product.related_products.map((rp, idx) => (
              <ProductCard key={rp.id} product={rp} index={idx} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

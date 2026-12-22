import { motion } from 'framer-motion'
import { Heart, Leaf, Minus, Plus, ShoppingCart, Star, Zap } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { formatCurrency, getImageUrl } from '../services/api'

export default function ProductCard({ product, index = 0 }) {
  const navigate = useNavigate()
  const { wishlistIds, toggleWishlist } = useAuth()
  const { addToCart, updateQuantity, getCartItemForProduct, busyId } = useCart()

  const cartItem = getCartItemForProduct(product.id)
  const isWishlisted = wishlistIds.has(product.id)
  const outOfStock = !product.is_in_stock
  const isLowStock = product.stock_quantity > 0 && product.stock_quantity <= (product.low_stock_threshold || 10)
  const busy = busyId === product.id || (cartItem && busyId === cartItem.id)

  const handleBuyNow = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (outOfStock) return
    if (!cartItem) {
      await addToCart(product, 1, false)
    }
    navigate('/checkout')
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.24) }}
      className="group relative flex flex-col rounded-3xl bg-white border border-emerald-900/8 nf-card-shadow nf-card-hover overflow-hidden"
    >
      {/* Top badges & Wishlist */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5FAF2]">
        <Link to={`/products/${product.slug}`} className="block h-full w-full">
          {product.image ? (
            <img
              src={getImageUrl(product.image)}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#e7f4e4] to-[#f5faf2] text-[#228B22]/40">
              <Leaf className="h-14 w-14" />
            </div>
          )}
        </Link>

        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {product.discount_percentage > 0 && (
            <span className="rounded-full bg-[#FF9800] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
              {product.discount_percentage}% OFF
            </span>
          )}
          {product.is_organic && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#228B22]/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
              <Leaf className="h-3 w-3" /> Organic
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            toggleWishlist(product.id)
          }}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full shadow-md transition ${
            isWishlisted
              ? 'bg-rose-500 text-white'
              : 'bg-white/90 text-gray-600 hover:bg-white hover:text-rose-500'
          }`}
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>

        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/45 backdrop-blur-[1px]">
            <span className="rounded-full bg-white px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-red-600 shadow">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#228B22]">
          <span className="truncate uppercase tracking-wider">{product.category_name}</span>
          {Number(product.average_rating) > 0 && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[#172817] shrink-0">
              <Star className="h-3 w-3 fill-[#FF9800] text-[#FF9800]" />
              {Number(product.average_rating).toFixed(1)}
            </span>
          )}
        </div>

        <Link
          to={`/products/${product.slug}`}
          className="mt-1.5 text-[15px] font-bold text-[#172817] line-clamp-1 hover:text-[#228B22] transition"
        >
          {product.name}
        </Link>

        <div className="mt-1 flex items-center justify-between text-xs text-gray-500">
          <span>{product.unit}</span>
          <span
            className={`font-semibold ${
              outOfStock ? 'text-red-600' : isLowStock ? 'text-[#FF9800]' : 'text-[#228B22]'
            }`}
          >
            {outOfStock
              ? 'Unavailable'
              : isLowStock
              ? `Only ${product.stock_quantity} left`
              : 'In Stock'}
          </span>
        </div>

        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-lg font-extrabold text-[#172817]">
            {formatCurrency(product.price)}
          </span>
          {Number(product.original_price) > Number(product.price) && (
            <span className="text-xs font-medium text-gray-400 line-through">
              {formatCurrency(product.original_price)}
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="mt-3.5 flex items-center gap-2 pt-1">
          {cartItem ? (
            <div className="flex flex-1 items-center justify-between rounded-xl bg-[#228B22] px-2 py-1.5 text-white shadow-sm">
              <button
                type="button"
                disabled={busy}
                onClick={() => updateQuantity(cartItem.id, cartItem.quantity - 1)}
                className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-white/20 transition"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="text-sm font-bold">{cartItem.quantity}</span>
              <button
                type="button"
                disabled={busy || cartItem.quantity >= product.stock_quantity}
                onClick={() => updateQuantity(cartItem.id, cartItem.quantity + 1)}
                className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-white/20 disabled:opacity-40 transition"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={outOfStock || busy}
              onClick={() => addToCart(product, 1, false)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#e7f4e4] px-3 py-2.5 text-xs font-bold text-[#165e16] hover:bg-[#228B22] hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              Add to Cart
            </button>
          )}
          <button
            type="button"
            disabled={outOfStock}
            onClick={handleBuyNow}
            className="flex items-center justify-center gap-1 rounded-xl bg-[#FF9800] px-3 py-2.5 text-xs font-bold text-white hover:bg-[#e68900] disabled:opacity-40 disabled:cursor-not-allowed transition shadow-sm"
            title="Buy Now"
          >
            <Zap className="h-3.5 w-3.5" />
            Buy
          </button>
        </div>
      </div>
    </motion.div>
  )
}

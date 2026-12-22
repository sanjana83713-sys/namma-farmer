import { useEffect, useState } from 'react'
import { ArrowRight, Minus, Plus, ShoppingCart, Tag, Trash2, Truck, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { formatCurrency, getImageUrl } from '../services/api'
import { couponAPI } from '../services/endpoints'

export default function CartPage() {
  const navigate = useNavigate()
  const { cart, appliedCoupon, setAppliedCoupon, updateQuantity, removeItem } = useCart()
  const { showToast } = useToast()

  const [couponInput, setCouponInput] = useState('')
  const [availableCoupons, setAvailableCoupons] = useState([])
  const [checkingCoupon, setCheckingCoupon] = useState(false)

  useEffect(() => {
    couponAPI.available().then((res) => setAvailableCoupons(res.data || [])).catch(() => {})
  }, [])

  const subtotal = Number(cart.subtotal || 0)
  const delivery = Number(cart.delivery_charge || 0)
  const discount = appliedCoupon ? Math.min(Number(appliedCoupon.discount_amount || 0), subtotal) : 0
  const finalTotal = Math.max(subtotal - discount + delivery, 0)

  const handleApplyCoupon = async (codeToUse) => {
    const code = (codeToUse || couponInput).trim().toUpperCase()
    if (!code) return
    setCheckingCoupon(true)
    try {
      const res = await couponAPI.validate(code, subtotal)
      setAppliedCoupon(res.data)
      setCouponInput('')
      showToast(res.data.message)
    } catch (err) {
      showToast(err.response?.data?.detail || 'Invalid coupon code.', 'error')
      setAppliedCoupon(null)
    } finally {
      setCheckingCoupon(false)
    }
  }

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-[2rem] bg-white border border-emerald-900/10 shadow-lg text-[#228B22]/60">
          <ShoppingCart className="h-11 w-11" />
        </div>
        <h1 className="mt-6 text-3xl font-bold text-[#123012]" style={{ fontFamily: 'var(--font-display)' }}>
          Your Basket is Empty
        </h1>
        <p className="mt-2 text-gray-600">
          Fill it with crisp leafy greens, sweet seasonal fruits, and farm-fresh vegetables!
        </p>
        <Link
          to="/products"
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#228B22] px-7 py-3.5 text-sm font-bold text-white hover:bg-[#165e16] shadow-lg"
        >
          Start Shopping <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      <h1
        className="text-3xl font-bold text-[#123012] mb-8"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        Shopping Cart ({cart.total_items} items)
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Items List */}
        <div className="lg:col-span-8 space-y-4">
          {cart.items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-3xl bg-white p-4 sm:p-5 border border-emerald-900/8 nf-card-shadow"
            >
              <Link to={`/products/${item.product.slug}`} className="shrink-0">
                <img
                  src={getImageUrl(item.product.image)}
                  alt={item.product.name}
                  className="h-24 w-24 rounded-2xl object-cover bg-[#F5FAF2]"
                />
              </Link>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#228B22]">
                  {item.product.category_name}
                </p>
                <Link
                  to={`/products/${item.product.slug}`}
                  className="text-lg font-bold text-[#172817] hover:text-[#228B22] transition"
                >
                  {item.product.name}
                </Link>
                <p className="text-xs text-gray-500 mt-0.5">
                  {formatCurrency(item.product.price)} / {item.product.unit}
                </p>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-5">
                <div className="flex items-center gap-2 rounded-2xl bg-[#F5FAF2] border border-emerald-900/10 px-2 py-1">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#165e16] hover:bg-emerald-50 shadow-xs"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-7 text-center text-sm font-extrabold">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#165e16] hover:bg-emerald-50 shadow-xs"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="text-right min-w-[76px]">
                  <p className="text-base font-extrabold text-[#172817]">
                    {formatCurrency(item.line_total)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  className="p-2 text-gray-400 hover:text-red-500 transition"
                  aria-label="Remove item"
                >
                  <Trash2 className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary Card */}
        <div className="lg:col-span-4 space-y-5 sticky top-24">
          {/* Coupons */}
          <div className="rounded-3xl bg-white p-5 border border-emerald-900/8 nf-card-shadow">
            <h3 className="text-sm font-extrabold text-[#172817] flex items-center gap-2 mb-3">
              <Tag className="h-4 w-4 text-[#FF9800]" /> Apply Coupon Code
            </h3>
            {appliedCoupon ? (
              <div className="flex items-center justify-between rounded-2xl bg-[#e7f4e4] px-4 py-3 text-sm">
                <div>
                  <p className="font-extrabold text-[#165e16]">{appliedCoupon.code}</p>
                  <p className="text-xs text-[#228B22]">Saved {formatCurrency(discount)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setAppliedCoupon(null)}
                  className="rounded-full p-1 text-[#165e16] hover:bg-white"
                  aria-label="Remove coupon"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    handleApplyCoupon()
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Enter code (e.g. FRESH15)"
                    className="flex-1 rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-3.5 py-2.5 text-sm uppercase focus:border-[#228B22] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={checkingCoupon}
                    className="rounded-2xl bg-[#172817] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#228B22] disabled:opacity-50"
                  >
                    Apply
                  </button>
                </form>
                {availableCoupons.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    {availableCoupons.slice(0, 3).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleApplyCoupon(c.code)}
                        className="w-full flex items-center justify-between rounded-xl border border-dashed border-[#228B22]/35 bg-[#F5FAF2] px-3 py-2 text-left text-xs hover:bg-emerald-50 transition"
                      >
                        <span className="font-extrabold text-[#165e16]">{c.code}</span>
                        <span className="text-gray-500 truncate ml-2">{c.description}</span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Bill Summary */}
          <div className="rounded-3xl bg-white p-6 border border-emerald-900/8 nf-card-shadow space-y-3">
            <h3 className="text-base font-extrabold text-[#172817]">Order Summary</h3>
            <div className="space-y-2 text-sm text-gray-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-semibold text-[#172817]">{formatCurrency(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#228B22]">
                  <span>Coupon Discount ({appliedCoupon?.code})</span>
                  <span className="font-bold">-{formatCurrency(discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Delivery Charges</span>
                <span className="font-semibold text-[#228B22]">
                  {delivery === 0 ? 'FREE' : formatCurrency(delivery)}
                </span>
              </div>
              <div className="flex justify-between border-t border-emerald-900/10 pt-3 text-lg font-extrabold text-[#123012]">
                <span>Total Payable</span>
                <span>{formatCurrency(finalTotal)}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-2xl bg-[#F5FAF2] px-3.5 py-2.5 text-xs font-medium text-[#165e16]">
              <Truck className="h-4 w-4 shrink-0" />
              Estimated delivery in 45–60 minutes
            </div>
            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#228B22] py-3.5 text-sm font-bold text-white shadow-lg shadow-[#228B22]/25 hover:bg-[#165e16] transition"
            >
              Proceed to Checkout <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

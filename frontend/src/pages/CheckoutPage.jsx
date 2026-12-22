import { useEffect, useState } from 'react'
import {
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  Truck,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import Modal from '../components/Modal'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { formatCurrency, getImageUrl } from '../services/api'
import { authAPI, orderAPI, paymentAPI } from '../services/endpoints'

const SLOTS = [
  'Express (45-60 mins)',
  'Today, 4:00 PM – 6:00 PM',
  'Today, 6:00 PM – 8:00 PM',
  'Tomorrow Morning, 7:00 AM – 9:00 AM',
]

export default function CheckoutPage() {
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  const { cart, appliedCoupon, setAppliedCoupon, fetchCart } = useCart()
  const { showToast } = useToast()

  const [form, setForm] = useState({
    customer_name: user?.full_name || '',
    mobile_number: user?.phone || '',
    email: user?.email || '',
    delivery_address: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    pin_code: '560038',
    delivery_slot: SLOTS[0],
    payment_method: 'razorpay',
    notes: '',
  })
  const [savedAddresses, setSavedAddresses] = useState([])
  const [placing, setPlacing] = useState(false)
  const [sandboxData, setSandboxData] = useState(null)
  const [paymentChannel, setPaymentChannel] = useState('upi')
  const [verifying, setVerifying] = useState(false)

  useEffect(() => {
    if (isAuthenticated) {
      setForm((f) => ({
        ...f,
        customer_name: f.customer_name || user?.full_name || '',
        mobile_number: f.mobile_number || user?.phone || '',
        email: f.email || user?.email || '',
      }))
      authAPI
        .getAddresses()
        .then((res) => {
          const list = res.data.results || res.data || []
          setSavedAddresses(list)
          const def = list.find((a) => a.is_default) || list[0]
          if (def) {
            setForm((f) => ({
              ...f,
              customer_name: def.recipient_name,
              mobile_number: def.mobile_number,
              delivery_address: `${def.street_address}${def.landmark ? `, ${def.landmark}` : ''}`,
              city: def.city,
              state: def.state,
              pin_code: def.pin_code,
            }))
          }
        })
        .catch(() => {})
    }
  }, [isAuthenticated, user])

  const subtotal = Number(cart.subtotal || 0)
  const delivery = Number(cart.delivery_charge || 0)
  const discount = appliedCoupon ? Math.min(Number(appliedCoupon.discount_amount || 0), subtotal) : 0
  const total = Math.max(subtotal - discount + delivery, 0)

  const openRazorpayScript = () =>
    new Promise((resolve) => {
      if (window.Razorpay) return resolve(true)
      const s = document.createElement('script')
      s.src = 'https://checkout.razorpay.com/v1/checkout.js'
      s.onload = () => resolve(true)
      s.onerror = () => resolve(false)
      document.body.appendChild(s)
    })

  const handlePlaceOrder = async (e) => {
    e.preventDefault()
    if (!isAuthenticated) {
      showToast('Please sign in to place your order.', 'info')
      navigate('/login?next=/checkout')
      return
    }
    if (!cart.items?.length) {
      showToast('Your cart is empty.', 'error')
      return
    }
    setPlacing(true)
    try {
      const orderRes = await orderAPI.create({
        ...form,
        coupon_code: appliedCoupon?.code || '',
      })
      const createdOrder = orderRes.data
      setAppliedCoupon(null)
      await fetchCart()

      if (form.payment_method === 'cod') {
        showToast(`Order ${createdOrder.order_number} placed successfully!`)
        navigate(`/track-order?order=${createdOrder.order_number}`)
        return
      }

      // Initialize Razorpay order
      const rzpRes = await paymentAPI.createRazorpayOrder(createdOrder.id)
      const rzpInfo = rzpRes.data

      if (rzpInfo.mode === 'sandbox') {
        setSandboxData(rzpInfo)
        return
      }

      const loaded = await openRazorpayScript()
      if (!loaded) {
        showToast('Razorpay SDK could not load. Check your connection.', 'error')
        navigate(`/track-order?order=${createdOrder.order_number}`)
        return
      }

      const rzp = new window.Razorpay({
        key: rzpInfo.key_id,
        amount: rzpInfo.amount,
        currency: rzpInfo.currency,
        name: 'NAMMA FARMER',
        description: `Order ${rzpInfo.order_number}`,
        order_id: rzpInfo.razorpay_order_id,
        prefill: rzpInfo.customer,
        theme: { color: '#228B22' },
        handler: async (response) => {
          await paymentAPI.verifyRazorpay({
            order_id: createdOrder.id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            payment_channel: 'razorpay',
          })
          showToast('Payment verified! Your order is confirmed.')
          navigate(`/track-order?order=${createdOrder.order_number}`)
        },
        modal: {
          ondismiss: () => {
            showToast('Payment cancelled. You can track or retry from My Orders.', 'info')
            navigate(`/track-order?order=${createdOrder.order_number}`)
          },
        },
      })
      rzp.open()
    } catch (err) {
      const msg =
        err.response?.data?.detail ||
        Object.values(err.response?.data || {}).flat().join(' ') ||
        'Could not place order. Please review your details.'
      showToast(msg, 'error')
    } finally {
      setPlacing(false)
    }
  }

  const handleSandboxConfirm = async () => {
    if (!sandboxData) return
    setVerifying(true)
    try {
      await paymentAPI.verifyRazorpay({
        order_id: sandboxData.order_id,
        razorpay_order_id: sandboxData.razorpay_order_id,
        payment_channel: paymentChannel,
      })
      const orderNo = sandboxData.order_number
      setSandboxData(null)
      showToast('Payment verified! Order confirmed.')
      navigate(`/track-order?order=${orderNo}`)
    } catch {
      showToast('Verification failed.', 'error')
    } finally {
      setVerifying(false)
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="rounded-3xl bg-white p-10 border border-emerald-900/10 nf-card-shadow">
          <Lock className="mx-auto h-12 w-12 text-[#228B22]" />
          <h2 className="mt-4 text-2xl font-bold text-[#172817]">Sign in to complete checkout</h2>
          <p className="mt-2 text-sm text-gray-600">
            Your cart items will automatically sync once you sign in.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/login?next=/checkout" className="rounded-2xl bg-[#228B22] px-6 py-3 text-sm font-bold text-white hover:bg-[#165e16]">
              Login
            </Link>
            <Link to="/register?next=/checkout" className="rounded-2xl border border-[#228B22] px-6 py-3 text-sm font-bold text-[#228B22]">
              Create Account
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-bold text-[#123012] mb-8" style={{ fontFamily: 'var(--font-display)' }}>
        Secure Checkout
      </h1>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Form */}
        <div className="lg:col-span-7 space-y-6">
          {/* Saved addresses quick pick */}
          {savedAddresses.length > 0 && (
            <div className="rounded-3xl bg-white p-5 border border-emerald-900/8 nf-card-shadow">
              <h3 className="text-sm font-extrabold text-[#172817] mb-3">Saved Addresses</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        customer_name: addr.recipient_name,
                        mobile_number: addr.mobile_number,
                        delivery_address: `${addr.street_address}${addr.landmark ? `, ${addr.landmark}` : ''}`,
                        city: addr.city,
                        state: addr.state,
                        pin_code: addr.pin_code,
                      }))
                    }
                    className="rounded-2xl border border-emerald-900/12 bg-[#F5FAF2] p-3 text-left text-xs hover:border-[#228B22] transition"
                  >
                    <p className="font-extrabold uppercase text-[#228B22]">{addr.label}</p>
                    <p className="font-bold text-[#172817] mt-0.5">{addr.recipient_name}</p>
                    <p className="text-gray-600 line-clamp-2 mt-0.5">
                      {addr.street_address}, {addr.city} - {addr.pin_code}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Delivery details */}
          <div className="rounded-3xl bg-white p-6 border border-emerald-900/8 nf-card-shadow space-y-4">
            <h2 className="text-lg font-extrabold text-[#172817]">1. Delivery Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-gray-600">Full Name *</label>
                <input
                  required
                  autoComplete="name"
                  value={form.customer_name}
                  onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                  className="mt-1 w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-2.5 text-sm focus:border-[#228B22] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600">Mobile Number *</label>
                <input
                  required
                  type="tel"
                  autoComplete="tel"
                  value={form.mobile_number}
                  onChange={(e) => setForm({ ...form, mobile_number: e.target.value })}
                  className="mt-1 w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-2.5 text-sm focus:border-[#228B22] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-gray-600">Email Address *</label>
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="mt-1 w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-2.5 text-sm focus:border-[#228B22] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-gray-600">Delivery Address *</label>
                <textarea
                  required
                  rows={2}
                  autoComplete="street-address"
                  placeholder="House/Flat No., Building, Street, Landmark"
                  value={form.delivery_address}
                  onChange={(e) => setForm({ ...form, delivery_address: e.target.value })}
                  className="mt-1 w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-2.5 text-sm focus:border-[#228B22] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600">City *</label>
                <input
                  required
                  autoComplete="address-level2"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="mt-1 w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-2.5 text-sm focus:border-[#228B22] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600">State *</label>
                <input
                  required
                  autoComplete="address-level1"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="mt-1 w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-2.5 text-sm focus:border-[#228B22] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600">PIN Code *</label>
                <input
                  required
                  autoComplete="postal-code"
                  value={form.pin_code}
                  onChange={(e) => setForm({ ...form, pin_code: e.target.value })}
                  className="mt-1 w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-2.5 text-sm focus:border-[#228B22] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600">Delivery Slot</label>
                <select
                  value={form.delivery_slot}
                  onChange={(e) => setForm({ ...form, delivery_slot: e.target.value })}
                  className="mt-1 w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-2.5 text-sm focus:border-[#228B22] focus:bg-white focus:outline-none"
                >
                  {SLOTS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="rounded-3xl bg-white p-6 border border-emerald-900/8 nf-card-shadow space-y-4">
            <h2 className="text-lg font-extrabold text-[#172817]">2. Payment Method</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setForm({ ...form, payment_method: 'razorpay' })}
                className={`rounded-2xl border-2 p-4 text-left transition ${
                  form.payment_method === 'razorpay'
                    ? 'border-[#228B22] bg-[#e7f4e4]/60'
                    : 'border-emerald-900/10 bg-white hover:border-[#228B22]/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <CreditCard className="h-5 w-5 text-[#228B22]" />
                  {form.payment_method === 'razorpay' && <CheckCircle2 className="h-5 w-5 text-[#228B22]" />}
                </div>
                <p className="mt-2 font-bold text-sm text-[#172817]">Pay Online (Razorpay)</p>
                <p className="text-xs text-gray-500 mt-0.5">UPI, Debit/Credit Cards, Net Banking</p>
              </button>

              <button
                type="button"
                onClick={() => setForm({ ...form, payment_method: 'cod' })}
                className={`rounded-2xl border-2 p-4 text-left transition ${
                  form.payment_method === 'cod'
                    ? 'border-[#228B22] bg-[#e7f4e4]/60'
                    : 'border-emerald-900/10 bg-white hover:border-[#228B22]/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Banknote className="h-5 w-5 text-[#FF9800]" />
                  {form.payment_method === 'cod' && <CheckCircle2 className="h-5 w-5 text-[#228B22]" />}
                </div>
                <p className="mt-2 font-bold text-sm text-[#172817]">Cash on Delivery</p>
                <p className="text-xs text-gray-500 mt-0.5">Pay cash or UPI when veggies arrive</p>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5 sticky top-24 rounded-3xl bg-white p-6 border border-emerald-900/8 nf-card-shadow space-y-5">
          <h2 className="text-lg font-extrabold text-[#172817]">Order Summary</h2>
          <div className="max-h-64 overflow-y-auto space-y-3 pr-1">
            {cart.items?.map((item) => (
              <div key={item.id} className="flex items-center gap-3">
                <img
                  src={getImageUrl(item.product.image)}
                  alt={item.product.name}
                  className="h-12 w-12 rounded-xl object-cover bg-[#F5FAF2]"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-[#172817] truncate">{item.product.name}</p>
                  <p className="text-xs text-gray-500">Qty: {item.quantity} × {formatCurrency(item.product.price)}</p>
                </div>
                <span className="text-sm font-bold text-[#172817]">{formatCurrency(item.line_total)}</span>
              </div>
            ))}
          </div>

          <div className="space-y-2 border-t border-emerald-900/10 pt-4 text-sm text-gray-600">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-semibold text-[#172817]">{formatCurrency(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-[#228B22]">
                <span>Coupon ({appliedCoupon?.code})</span>
                <span className="font-bold">-{formatCurrency(discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Delivery</span>
              <span className="font-semibold text-[#228B22]">
                {delivery === 0 ? 'FREE' : formatCurrency(delivery)}
              </span>
            </div>
            <div className="flex justify-between border-t border-emerald-900/10 pt-3 text-xl font-extrabold text-[#123012]">
              <span>Grand Total</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={placing || !cart.items?.length}
            className="w-full rounded-2xl bg-[#228B22] py-4 text-sm font-extrabold text-white shadow-xl shadow-[#228B22]/25 hover:bg-[#165e16] disabled:opacity-50 transition"
          >
            {placing
              ? 'Processing Order...'
              : form.payment_method === 'razorpay'
              ? `Pay ${formatCurrency(total)} & Place Order`
              : `Place Order (COD) • ${formatCurrency(total)}`}
          </button>

          <div className="flex items-center justify-center gap-4 text-[11px] font-medium text-gray-500">
            <span className="flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-[#228B22]" /> Secure Checkout</span>
            <span className="flex items-center gap-1"><Truck className="h-3.5 w-3.5 text-[#228B22]" /> Fresh Guarantee</span>
          </div>
        </div>
      </form>

      {/* Razorpay Test Sandbox Modal (used only when live Razorpay keys are not set in .env) */}
      <Modal
        open={!!sandboxData}
        onClose={() => {
          const ord = sandboxData?.order_number
          setSandboxData(null)
          if (ord) navigate(`/track-order?order=${ord}`)
        }}
        title="Razorpay Checkout (Test Sandbox)"
      >
        <div className="space-y-4">
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
            Running in local test sandbox because <code>RAZORPAY_KEY_ID</code> is not set in{' '}
            <code>backend/.env</code>. Real Razorpay Checkout & HMAC verification activate automatically when you add test/live keys.
          </div>
          <div className="rounded-2xl bg-[#F5FAF2] p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Order {sandboxData?.order_number}</p>
              <p className="text-lg font-extrabold text-[#123012]">
                {formatCurrency((sandboxData?.amount || 0) / 100)}
              </p>
            </div>
            <ShieldCheck className="h-7 w-7 text-[#228B22]" />
          </div>
          <div className="space-y-2">
            {[
              { id: 'upi', label: 'UPI (GPay / PhonePe / Paytm)', icon: Smartphone },
              { id: 'card', label: 'Debit / Credit Card', icon: CreditCard },
              { id: 'netbanking', label: 'Net Banking (HDFC / SBI / ICICI)', icon: Building2 },
            ].map((ch) => {
              const Icon = ch.icon
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setPaymentChannel(ch.id)}
                  className={`w-full flex items-center gap-3 rounded-2xl border p-3.5 text-left text-sm font-semibold ${
                    paymentChannel === ch.id
                      ? 'border-[#228B22] bg-[#e7f4e4] text-[#165e16]'
                      : 'border-gray-200 bg-white text-gray-700'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {ch.label}
                </button>
              )
            })}
          </div>
          <button
            type="button"
            disabled={verifying}
            onClick={handleSandboxConfirm}
            className="w-full rounded-2xl bg-[#228B22] py-3.5 text-sm font-extrabold text-white hover:bg-[#165e16] disabled:opacity-50"
          >
            {verifying ? 'Verifying Payment...' : 'Simulate Successful Payment'}
          </button>
        </div>
      </Modal>
    </div>
  )
}

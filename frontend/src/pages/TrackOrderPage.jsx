import { useEffect, useState } from 'react'
import { MapPin, Package, Search, XCircle } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import OrderStatusTimeline from '../components/OrderStatusTimeline'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { formatCurrency, getImageUrl } from '../services/api'
import { orderAPI } from '../services/endpoints'

export default function TrackOrderPage() {
  const { isAuthenticated } = useAuth()
  const { showToast } = useToast()
  const [params, setParams] = useSearchParams()
  const [orderNumber, setOrderNumber] = useState(params.get('order') || '')
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const fetchOrder = async (num) => {
    if (!num) return
    setLoading(true)
    setError('')
    try {
      const res = await orderAPI.track(num.trim())
      setOrder(res.data)
    } catch (err) {
      setOrder(null)
      setError(err.response?.data?.detail || 'Order not found. Check your order number.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const initial = params.get('order')
    if (initial && isAuthenticated) {
      setOrderNumber(initial)
      fetchOrder(initial)
    }
  }, [params, isAuthenticated])

  const handleCancel = async () => {
    if (!order) return
    try {
      const res = await orderAPI.cancel(order.id, 'Cancelled by customer from tracking page')
      setOrder(res.data)
      showToast('Order cancelled and stock restored.', 'info')
    } catch (err) {
      showToast(err.response?.data?.detail || 'Cannot cancel this order.', 'error')
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-[#228B22]">Live Order Tracker</p>
        <h1 className="mt-1 text-3xl font-bold text-[#123012]" style={{ fontFamily: 'var(--font-display)' }}>
          Track Your Fresh Delivery
        </h1>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          setParams({ order: orderNumber.trim() })
          fetchOrder(orderNumber)
        }}
        className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="Enter Order ID (e.g. NF-SEED-1007)"
            className="w-full rounded-2xl border border-emerald-900/15 bg-white py-3 pl-10 pr-4 text-sm focus:border-[#228B22] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-2xl bg-[#228B22] px-6 py-3 text-sm font-bold text-white hover:bg-[#165e16]"
        >
          Track Order
        </button>
      </form>

      {!isAuthenticated && (
        <div className="rounded-3xl bg-white p-8 text-center border border-emerald-900/10">
          <p className="text-sm text-gray-600">Please sign in to view your live order status.</p>
          <Link to="/login" className="mt-4 inline-block rounded-2xl bg-[#228B22] px-6 py-2.5 text-sm font-bold text-white">
            Sign In
          </Link>
        </div>
      )}

      {loading && <div className="h-64 rounded-3xl bg-white/70 animate-pulse" />}
      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-center text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {order && (
        <div className="space-y-6">
          <div className="rounded-3xl bg-white p-6 sm:p-8 border border-emerald-900/8 nf-card-shadow space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-emerald-900/10 pb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#228B22]">Order Number</p>
                <h2 className="text-2xl font-extrabold text-[#123012]">{order.order_number}</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Placed on {new Date(order.created_at).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-[#e7f4e4] px-4 py-1.5 text-xs font-extrabold text-[#165e16]">
                  {order.status_display}
                </span>
                {order.can_cancel && (
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Cancel
                  </button>
                )}
              </div>
            </div>

            <OrderStatusTimeline status={order.status} statusHistory={order.status_history} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-emerald-900/10 text-sm">
              <div className="rounded-2xl bg-[#F5FAF2] p-4">
                <p className="text-xs font-bold uppercase text-[#228B22] flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" /> Delivery Address
                </p>
                <p className="font-bold text-[#172817] mt-1">{order.customer_name}</p>
                <p className="text-gray-600 text-xs mt-0.5">
                  {order.delivery_address}, {order.city}, {order.state} - {order.pin_code}
                </p>
                <p className="text-xs text-gray-500 mt-1">Mobile: {order.mobile_number}</p>
              </div>
              <div className="rounded-2xl bg-[#F5FAF2] p-4">
                <p className="text-xs font-bold uppercase text-[#228B22] flex items-center gap-1.5">
                  <Package className="h-3.5 w-3.5" /> Payment & Total
                </p>
                <p className="text-sm font-semibold text-[#172817] mt-1">{order.payment_method_display}</p>
                <p className="text-xs text-gray-600 mt-0.5">
                  Payment Status: <strong className="uppercase">{order.payment_status_display}</strong>
                </p>
                <p className="text-lg font-extrabold text-[#123012] mt-1">
                  {formatCurrency(order.total_amount)}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-white p-6 border border-emerald-900/8 nf-card-shadow">
            <h3 className="text-base font-extrabold text-[#172817] mb-4">Items in This Order</h3>
            <div className="divide-y divide-gray-100">
              {order.items?.map((item) => (
                <div key={item.id} className="py-3 flex items-center gap-4">
                  <img
                    src={getImageUrl(item.product_image)}
                    alt={item.product_name}
                    className="h-14 w-14 rounded-xl object-cover bg-[#F5FAF2]"
                  />
                  <div className="flex-1">
                    <p className="text-sm font-bold text-[#172817]">{item.product_name}</p>
                    <p className="text-xs text-gray-500">
                      {item.quantity} × {formatCurrency(item.unit_price)} ({item.unit})
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-[#172817]">
                    {formatCurrency(item.line_total)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

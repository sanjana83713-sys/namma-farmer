import { useEffect, useState } from 'react'
import { Edit2, Plus, Trash2 } from 'lucide-react'
import Modal from '../../components/Modal'
import { useToast } from '../../context/ToastContext'
import { formatCurrency } from '../../services/api'
import {
  authAPI,
  categoryAPI,
  couponAPI,
  inventoryAPI,
  orderAPI,
  paymentAPI,
} from '../../services/endpoints'

/* ===== CATEGORIES ===== */
export function AdminCategoriesPage() {
  const { showToast } = useToast()
  const [items, setItems] = useState([])
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name: '', description: '', display_order: 0, is_active: true })

  const load = () =>
    categoryAPI.list({ include_inactive: true }).then((r) => setItems(r.data.results || r.data || []))
  useEffect(() => {
    load().catch(() => {})
  }, [])

  const save = async (e) => {
    e.preventDefault()
    try {
      if (editing) await categoryAPI.update(editing.id, form)
      else await categoryAPI.create(form)
      showToast('Category saved!')
      setOpen(false)
      load()
    } catch {
      showToast('Could not save category.', 'error')
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-extrabold text-[#123012]">Categories</h2>
        <button
          type="button"
          onClick={() => {
            setEditing(null)
            setForm({ name: '', description: '', display_order: items.length + 1, is_active: true })
            setOpen(true)
          }}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-[#228B22] px-4 py-2.5 text-sm font-bold text-white"
        >
          <Plus className="h-4 w-4" /> Add Category
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((c) => (
          <div key={c.id} className="rounded-3xl bg-white p-5 border border-emerald-900/8 nf-card-shadow">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-extrabold text-[#172817]">{c.name}</h3>
                <p className="text-xs text-[#228B22] font-semibold">{c.product_count} products</p>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(c)
                    setForm({ name: c.name, description: c.description, display_order: c.display_order, is_active: c.is_active })
                    setOpen(true)
                  }}
                  className="rounded-xl bg-[#e7f4e4] p-2 text-[#165e16]"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!confirm(`Delete ${c.name}?`)) return
                    await categoryAPI.remove(c.id).catch(() => showToast('Category has products attached.', 'error'))
                    load()
                  }}
                  className="rounded-xl bg-red-50 p-2 text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <p className="mt-2 text-xs text-gray-500">{c.description}</p>
          </div>
        ))}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Category' : 'Add Category'}>
        <form onSubmit={save} className="space-y-3">
          <input required placeholder="Category Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-emerald-900/15 px-3 py-2 text-sm" />
          <textarea rows={3} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-xl border border-emerald-900/15 px-3 py-2 text-sm" />
          <input type="number" placeholder="Order" value={form.display_order} onChange={(e) => setForm({ ...form, display_order: Number(e.target.value) })} className="w-full rounded-xl border border-emerald-900/15 px-3 py-2 text-sm" />
          <button type="submit" className="w-full rounded-2xl bg-[#228B22] py-3 text-sm font-bold text-white">Save Category</button>
        </form>
      </Modal>
    </div>
  )
}

/* ===== ORDERS ===== */
const ORDER_STATUSES = [
  ['order_placed', 'Order Placed'],
  ['order_confirmed', 'Order Confirmed'],
  ['preparing', 'Preparing Your Order'],
  ['out_for_delivery', 'Out for Delivery'],
  ['delivered', 'Delivered'],
  ['cancelled', 'Cancelled'],
]

export function AdminOrdersPage() {
  const { showToast } = useToast()
  const [orders, setOrders] = useState([])
  const [filter, setFilter] = useState('')

  const load = () =>
    orderAPI.list({ scope: 'all', status: filter || undefined }).then((r) => setOrders(r.data.results || r.data || []))
  useEffect(() => {
    load().catch(() => {})
  }, [filter])

  const changeStatus = async (orderId, newStatus) => {
    try {
      await orderAPI.updateStatus(orderId, newStatus)
      showToast('Delivery status updated!')
      load()
    } catch {
      showToast('Could not update status.', 'error')
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-extrabold text-[#123012]">Orders & Delivery Tracking</h2>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-2xl border border-emerald-900/15 bg-white px-4 py-2 text-sm font-semibold"
        >
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map(([val, lbl]) => (
            <option key={val} value={val}>{lbl}</option>
          ))}
        </select>
      </div>
      <div className="rounded-3xl bg-white border border-emerald-900/8 nf-card-shadow overflow-x-auto">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead>
            <tr className="border-b border-emerald-900/10 text-xs uppercase tracking-wider text-gray-500">
              <th className="p-4">Order</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Items</th>
              <th className="p-4">Total</th>
              <th className="p-4">Payment</th>
              <th className="p-4">Delivery Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-[#F5FAF2]/60">
                <td className="p-4">
                  <p className="font-bold text-[#123012]">{o.order_number}</p>
                  <p className="text-xs text-gray-400">{new Date(o.created_at).toLocaleDateString('en-IN')}</p>
                </td>
                <td className="p-4">
                  <p className="font-semibold">{o.customer_name}</p>
                  <p className="text-xs text-gray-500">{o.city} • {o.mobile_number}</p>
                </td>
                <td className="p-4 text-xs text-gray-600">{o.items?.length || 0} items</td>
                <td className="p-4 font-extrabold">{formatCurrency(o.total_amount)}</td>
                <td className="p-4 text-xs uppercase font-bold text-gray-600">
                  {o.payment_method} • <span className="text-[#228B22]">{o.payment_status}</span>
                </td>
                <td className="p-4">
                  <select
                    value={o.status}
                    onChange={(e) => changeStatus(o.id, e.target.value)}
                    className="rounded-xl border border-emerald-900/15 bg-[#F5FAF2] px-3 py-1.5 text-xs font-bold text-[#165e16]"
                  >
                    {ORDER_STATUSES.map(([val, lbl]) => (
                      <option key={val} value={val}>{lbl}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ===== INVENTORY ===== */
export function AdminInventoryPage() {
  const { showToast } = useToast()
  const [items, setItems] = useState([])
  const [statusFilter, setStatusFilter] = useState('')

  const load = () =>
    inventoryAPI.list({ status: statusFilter || undefined }).then((r) => setItems(r.data.results || r.data || []))
  useEffect(() => {
    load().catch(() => {})
  }, [statusFilter])

  const adjust = async (inv, delta) => {
    try {
      await inventoryAPI.adjust(inv.id, {
        quantity_change: delta,
        transaction_type: delta > 0 ? 'restock' : 'adjustment',
        note: `Quick admin adjust (${delta > 0 ? '+' : ''}${delta})`,
      })
      showToast(`Stock updated for ${inv.product_name}`)
      load()
    } catch (err) {
      showToast(err.response?.data?.detail || 'Adjustment failed.', 'error')
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-extrabold text-[#123012]">Inventory & Low-Stock Alerts</h2>
        <div className="flex gap-2">
          {[['', 'All'], ['low', 'Low Stock'], ['out', 'Out of Stock']].map(([val, lbl]) => (
            <button
              key={val}
              type="button"
              onClick={() => setStatusFilter(val)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                statusFilter === val ? 'bg-[#228B22] text-white' : 'bg-white text-gray-700 border border-emerald-900/10'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>
      <div className="rounded-3xl bg-white border border-emerald-900/8 nf-card-shadow overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead>
            <tr className="border-b border-emerald-900/10 text-xs uppercase tracking-wider text-gray-500">
              <th className="p-4">Product</th>
              <th className="p-4">Category</th>
              <th className="p-4">Available</th>
              <th className="p-4">Alert Level</th>
              <th className="p-4 text-right">Quick Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {items.map((inv) => (
              <tr key={inv.id} className="hover:bg-[#F5FAF2]/60">
                <td className="p-4">
                  <p className="font-bold text-[#172817]">{inv.product_name}</p>
                  <p className="text-xs text-gray-500">{inv.product_sku}</p>
                </td>
                <td className="p-4 text-gray-600">{inv.category_name}</td>
                <td className="p-4">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                      inv.is_out_of_stock
                        ? 'bg-red-100 text-red-700'
                        : inv.is_low_stock
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-50 text-[#228B22]'
                    }`}
                  >
                    {inv.available_quantity} {inv.unit_label}
                  </span>
                </td>
                <td className="p-4 text-xs text-gray-500">≤ {inv.low_stock_threshold}</td>
                <td className="p-4 text-right space-x-1.5">
                  <button type="button" onClick={() => adjust(inv, -5)} className="rounded-xl bg-gray-100 px-2.5 py-1.5 text-xs font-bold hover:bg-gray-200">-5</button>
                  <button type="button" onClick={() => adjust(inv, 10)} className="rounded-xl bg-[#e7f4e4] px-2.5 py-1.5 text-xs font-bold text-[#165e16] hover:bg-[#228B22] hover:text-white">+10</button>
                  <button type="button" onClick={() => adjust(inv, 25)} className="rounded-xl bg-[#228B22] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#165e16]">+25</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ===== CUSTOMERS ===== */
export function AdminCustomersPage() {
  const [customers, setCustomers] = useState([])
  useEffect(() => {
    authAPI.getAdminCustomers().then((r) => setCustomers(r.data.results || r.data || [])).catch(() => {})
  }, [])
  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-extrabold text-[#123012]">Customers</h2>
      <div className="rounded-3xl bg-white border border-emerald-900/8 nf-card-shadow overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead>
            <tr className="border-b border-emerald-900/10 text-xs uppercase tracking-wider text-gray-500">
              <th className="p-4">Name</th>
              <th className="p-4">Email</th>
              <th className="p-4">Role</th>
              <th className="p-4">Orders</th>
              <th className="p-4 text-right">Total Spent</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {customers.map((c) => (
              <tr key={c.id}>
                <td className="p-4 font-bold text-[#172817]">{c.full_name}</td>
                <td className="p-4 text-gray-600">{c.email}</td>
                <td className="p-4">
                  <span className="rounded-full bg-[#e7f4e4] px-2.5 py-0.5 text-xs font-bold uppercase text-[#165e16]">
                    {c.role}
                  </span>
                </td>
                <td className="p-4">{c.orders_count}</td>
                <td className="p-4 text-right font-extrabold">{formatCurrency(c.total_spent)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ===== COUPONS ===== */
export function AdminCouponsPage() {
  const { showToast } = useToast()
  const [coupons, setCoupons] = useState([])
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({
    code: '',
    description: '',
    discount_type: 'percentage',
    discount_value: '10',
    min_order_amount: '299',
    valid_until: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 16),
    is_active: true,
  })

  const load = () => couponAPI.list().then((r) => setCoupons(r.data.results || r.data || []))
  useEffect(() => {
    load().catch(() => {})
  }, [])

  const save = async (e) => {
    e.preventDefault()
    try {
      await couponAPI.create({
        ...form,
        valid_until: new Date(form.valid_until).toISOString(),
      })
      showToast('Coupon created!')
      setOpen(false)
      load()
    } catch {
      showToast('Could not create coupon.', 'error')
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-extrabold text-[#123012]">Coupons & Discounts</h2>
        <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-2xl bg-[#228B22] px-4 py-2.5 text-sm font-bold text-white">
          <Plus className="h-4 w-4" /> New Coupon
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {coupons.map((c) => (
          <div key={c.id} className="rounded-3xl bg-white p-5 border border-emerald-900/8 nf-card-shadow">
            <div className="flex justify-between items-start">
              <span className="rounded-xl bg-[#FF9800] px-3 py-1 text-sm font-extrabold text-white">{c.code}</span>
              <button
                type="button"
                onClick={async () => {
                  await couponAPI.remove(c.id)
                  showToast('Coupon deleted', 'info')
                  load()
                }}
                className="text-gray-400 hover:text-red-500"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-sm font-semibold text-[#172817]">{c.description}</p>
            <p className="mt-1 text-xs text-gray-500">
              {c.discount_type === 'percentage' ? `${c.discount_value}% OFF` : `₹${c.discount_value} OFF`} • Min order ₹{c.min_order_amount}
            </p>
            <p className="mt-2 text-xs font-bold text-[#228B22]">Used {c.used_count} times</p>
          </div>
        ))}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Create Coupon">
        <form onSubmit={save} className="space-y-3">
          <input required placeholder="Code (e.g. SAVE25)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="w-full rounded-xl border border-emerald-900/15 px-3 py-2 text-sm uppercase" />
          <input required placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-xl border border-emerald-900/15 px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <select value={form.discount_type} onChange={(e) => setForm({ ...form, discount_type: e.target.value })} className="rounded-xl border border-emerald-900/15 px-3 py-2 text-sm">
              <option value="percentage">Percentage</option>
              <option value="fixed">Fixed ₹</option>
            </select>
            <input required type="number" step="0.01" placeholder="Value" value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: e.target.value })} className="rounded-xl border border-emerald-900/15 px-3 py-2 text-sm" />
          </div>
          <input type="number" placeholder="Min order amount" value={form.min_order_amount} onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })} className="w-full rounded-xl border border-emerald-900/15 px-3 py-2 text-sm" />
          <input type="datetime-local" value={form.valid_until} onChange={(e) => setForm({ ...form, valid_until: e.target.value })} className="w-full rounded-xl border border-emerald-900/15 px-3 py-2 text-sm" />
          <button type="submit" className="w-full rounded-2xl bg-[#228B22] py-3 text-sm font-bold text-white">Create Coupon</button>
        </form>
      </Modal>
    </div>
  )
}

/* ===== PAYMENTS ===== */
export function AdminPaymentsPage() {
  const [records, setRecords] = useState([])
  useEffect(() => {
    paymentAPI.listRecords({ scope: 'all' }).then((r) => setRecords(r.data.results || r.data || [])).catch(() => {})
  }, [])
  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-extrabold text-[#123012]">Payment Records</h2>
      <div className="rounded-3xl bg-white border border-emerald-900/8 nf-card-shadow overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-emerald-900/10 text-xs uppercase tracking-wider text-gray-500">
              <th className="p-4">Order</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Method</th>
              <th className="p-4">Gateway Ref</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {records.map((p) => (
              <tr key={p.id}>
                <td className="p-4 font-bold text-[#123012]">{p.order_number}</td>
                <td className="p-4">{p.customer_name}</td>
                <td className="p-4 uppercase text-xs font-bold">{p.payment_method} {p.payment_channel ? `(${p.payment_channel})` : ''}</td>
                <td className="p-4 font-mono text-xs text-gray-500">{p.provider_payment_id || '—'}</td>
                <td className="p-4">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                      p.status === 'paid'
                        ? 'bg-emerald-50 text-[#228B22]'
                        : p.status === 'failed'
                        ? 'bg-red-50 text-red-600'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {p.status}
                  </span>
                </td>
                <td className="p-4 text-right font-extrabold">{formatCurrency(p.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

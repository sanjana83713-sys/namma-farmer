import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  IndianRupee,
  Package,
  ShoppingBasket,
  TrendingUp,
  Users,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Link } from 'react-router-dom'
import { formatCurrency } from '../../services/api'
import { adminAPI } from '../../services/endpoints'

const PIE_COLORS = ['#228B22', '#FF9800', '#0ea5e9', '#8b5cf6', '#10b981', '#ef4444']

export default function AdminOverviewPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    adminAPI
      .analytics()
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-32 rounded-3xl bg-white animate-pulse" />
        ))}
      </div>
    )
  }

  const kpis = data?.kpis || {}

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[#123012]">Dashboard Overview</h2>
          <p className="text-sm text-gray-500">Real-time store metrics, sales trends & alerts</p>
        </div>
        <Link
          to="/admin/products"
          className="rounded-2xl bg-[#228B22] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#165e16]"
        >
          + Add Vegetable
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {[
          {
            label: 'Total Sales',
            value: formatCurrency(kpis.total_sales),
            sub: `Today: ${formatCurrency(kpis.today_sales)}`,
            icon: IndianRupee,
            color: 'bg-[#e7f4e4] text-[#228B22]',
          },
          {
            label: 'Total Orders',
            value: kpis.total_orders || 0,
            sub: `${kpis.pending_orders || 0} active / pending`,
            icon: Package,
            color: 'bg-amber-50 text-[#FF9800]',
          },
          {
            label: 'Total Customers',
            value: kpis.total_customers || 0,
            sub: 'Registered shoppers',
            icon: Users,
            color: 'bg-sky-50 text-sky-600',
          },
          {
            label: 'Active Products',
            value: kpis.total_products || 0,
            sub: `${kpis.low_stock_count || 0} low-stock alerts`,
            icon: ShoppingBasket,
            color: kpis.low_stock_count > 0 ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-[#228B22]',
          },
        ].map((card) => {
          const Icon = card.icon
          return (
            <div
              key={card.label}
              className="rounded-3xl bg-white p-5 border border-emerald-900/8 nf-card-shadow flex items-start justify-between"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  {card.label}
                </p>
                <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#123012]">
                  {card.value}
                </p>
                <p className="mt-1 text-xs font-medium text-gray-500">{card.sub}</p>
              </div>
              <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${card.color}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          )
        })}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 rounded-3xl bg-white p-6 border border-emerald-900/8 nf-card-shadow">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-extrabold text-[#172817] flex items-center gap-2">
                <TrendingUp className="h-4.5 w-4.5 text-[#228B22]" /> Sales Revenue (Last 14 Days)
              </h3>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.sales_trend || []}>
                <defs>
                  <linearGradient id="nfSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#228B22" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#228B22" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5efe2" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#4b5563' }} />
                <YAxis tick={{ fontSize: 11, fill: '#4b5563' }} />
                <Tooltip
                  formatter={(v) => [formatCurrency(v), 'Revenue']}
                  contentStyle={{ borderRadius: '14px', border: '1px solid #d1e7cc' }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#228B22"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#nfSales)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-4 rounded-3xl bg-white p-6 border border-emerald-900/8 nf-card-shadow">
          <h3 className="text-base font-extrabold text-[#172817] mb-4">Order Status Breakdown</h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.status_breakdown || []}
                  dataKey="count"
                  nameKey="label"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={4}
                >
                  {(data?.status_breakdown || []).map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-xs mt-2">
            {(data?.status_breakdown || []).map((row, idx) => (
              <div key={row.status} className="flex items-center gap-1.5 text-gray-600">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ background: PIE_COLORS[idx % PIE_COLORS.length] }}
                />
                <span className="truncate">
                  {row.label}: <strong>{row.count}</strong>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 rounded-3xl bg-white p-6 border border-emerald-900/8 nf-card-shadow">
          <h3 className="text-base font-extrabold text-[#172817] mb-4">Sales by Category</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.category_sales || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5efe2" />
                <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#4b5563' }} />
                <YAxis tick={{ fontSize: 11, fill: '#4b5563' }} />
                <Tooltip formatter={(v) => [formatCurrency(v), 'Revenue']} />
                <Bar dataKey="revenue" fill="#228B22" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="xl:col-span-5 rounded-3xl bg-white p-6 border border-emerald-900/8 nf-card-shadow">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-extrabold text-[#172817] flex items-center gap-2">
              <AlertTriangle className="h-4.5 w-4.5 text-[#FF9800]" /> Low-Stock Alerts
            </h3>
            <Link to="/admin/inventory" className="text-xs font-bold text-[#228B22] hover:underline">
              Manage
            </Link>
          </div>
          {data?.low_stock_alerts?.length > 0 ? (
            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {data.low_stock_alerts.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#172817] truncate">{item.product_name}</p>
                    <p className="text-xs text-gray-500">{item.sku}</p>
                  </div>
                  <span className="rounded-full bg-[#FF9800] px-2.5 py-1 text-xs font-extrabold text-white shrink-0">
                    {item.stock_quantity} left
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500 py-8 text-center">All products are well stocked!</p>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="rounded-3xl bg-white p-6 border border-emerald-900/8 nf-card-shadow overflow-x-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-extrabold text-[#172817]">Recent Orders</h3>
          <Link to="/admin/orders" className="text-xs font-bold text-[#228B22] hover:underline">
            View All Orders
          </Link>
        </div>
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-emerald-900/10 text-xs uppercase tracking-wider text-gray-500">
              <th className="py-3 pr-4">Order ID</th>
              <th className="py-3 pr-4">Customer</th>
              <th className="py-3 pr-4">Payment</th>
              <th className="py-3 pr-4">Status</th>
              <th className="py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {(data?.recent_orders || []).map((ord) => (
              <tr key={ord.id} className="hover:bg-[#F5FAF2]/60">
                <td className="py-3 pr-4 font-bold text-[#123012]">{ord.order_number}</td>
                <td className="py-3 pr-4">{ord.customer_name}</td>
                <td className="py-3 pr-4 uppercase text-xs font-semibold text-gray-600">
                  {ord.payment_method} ({ord.payment_status})
                </td>
                <td className="py-3 pr-4">
                  <span className="rounded-full bg-[#e7f4e4] px-2.5 py-1 text-xs font-bold text-[#165e16]">
                    {ord.status_display}
                  </span>
                </td>
                <td className="py-3 text-right font-extrabold">{formatCurrency(ord.total_amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

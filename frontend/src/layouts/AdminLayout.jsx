import { useState } from 'react'
import {
  ArrowLeft,
  Boxes,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShoppingBasket,
  Tag,
  TicketPercent,
  Users,
  X,
} from 'lucide-react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import BrandLogo from '../components/BrandLogo'
import { useAuth } from '../context/AuthContext'

const NAV_ITEMS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: ShoppingBasket },
  { to: '/admin/categories', label: 'Categories', icon: Tag },
  { to: '/admin/orders', label: 'Orders', icon: Package },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/coupons', label: 'Coupons', icon: TicketPercent },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
]

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen flex bg-[#f0f7ed]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-[#123012] text-emerald-50 border-r border-white/10">
        <div className="px-5 py-6 border-b border-white/10">
          <BrandLogo dark size="sm" />
          <span className="mt-3 inline-block rounded-full bg-[#FF9800]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FF9800]">
            Admin Console
          </span>
        </div>
        <nav className="flex-1 p-3.5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-[#228B22] text-white shadow-lg shadow-black/20'
                      : 'text-emerald-100/75 hover:bg-white/8 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4.5 w-4.5" />
                {item.label}
              </NavLink>
            )
          })}
        </nav>
        <div className="p-3.5 border-t border-white/10 space-y-1.5">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-medium text-emerald-100/80 hover:bg-white/10 hover:text-white transition"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Storefront
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-medium text-rose-300 hover:bg-rose-500/15 transition"
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 flex w-64 flex-col bg-[#123012] text-emerald-50">
            <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
              <BrandLogo dark size="sm" />
              <button type="button" onClick={() => setSidebarOpen(false)} className="text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-semibold ${
                        isActive ? 'bg-[#228B22] text-white' : 'text-emerald-100/80 hover:bg-white/10'
                      }`
                    }
                  >
                    <Icon className="h-4.5 w-4.5" />
                    {item.label}
                  </NavLink>
                )
              })}
            </nav>
            <Link to="/" className="m-3 flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm text-emerald-100 hover:bg-white/10">
              <ArrowLeft className="h-4 w-4" /> Storefront
            </Link>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-emerald-900/10 bg-white/90 backdrop-blur px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-xl border border-emerald-900/10 p-2 text-[#172817]"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold text-[#172817]">
                NAMMA FARMER Management
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right leading-tight">
              <p className="text-xs font-bold text-[#172817]">{user?.full_name}</p>
              <p className="text-[11px] text-[#228B22] font-semibold">Administrator</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#228B22] text-sm font-bold text-white">
              {user?.full_name?.charAt(0)?.toUpperCase() || 'A'}
            </div>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

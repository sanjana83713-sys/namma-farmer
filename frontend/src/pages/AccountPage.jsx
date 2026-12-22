import { useEffect, useState } from 'react'
import { Heart, MapPin, Package, Plus, Trash2, User } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import Modal from '../components/Modal'
import ProductCard from '../components/ProductCard'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { formatCurrency } from '../services/api'
import { authAPI, orderAPI } from '../services/endpoints'

export default function AccountPage() {
  const { user, isAuthenticated, updateUser, fetchWishlist } = useAuth()
  const { showToast } = useToast()
  const [params, setParams] = useSearchParams()
  const activeTab = params.get('tab') || 'profile'

  const [profileForm, setProfileForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    preferred_location: user?.preferred_location || '',
  })
  const [orders, setOrders] = useState([])
  const [addresses, setAddresses] = useState([])
  const [wishlist, setWishlist] = useState([])
  const [addrModal, setAddrModal] = useState(false)
  const [newAddr, setNewAddr] = useState({
    label: 'home',
    recipient_name: user?.full_name || '',
    mobile_number: user?.phone || '',
    street_address: '',
    landmark: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    pin_code: '560038',
    is_default: false,
  })

  useEffect(() => {
    if (!isAuthenticated) return
    setProfileForm({
      full_name: user?.full_name || '',
      phone: user?.phone || '',
      preferred_location: user?.preferred_location || '',
    })
    orderAPI.list().then((r) => setOrders(r.data.results || r.data || [])).catch(() => {})
    authAPI.getAddresses().then((r) => setAddresses(r.data.results || r.data || [])).catch(() => {})
    authAPI.getWishlist().then((r) => setWishlist(r.data || [])).catch(() => {})
  }, [isAuthenticated, user, activeTab])

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="rounded-3xl bg-white p-10 border border-emerald-900/10 nf-card-shadow">
          <User className="mx-auto h-12 w-12 text-[#228B22]" />
          <h2 className="mt-4 text-2xl font-bold text-[#172817]">Please sign in</h2>
          <p className="mt-2 text-sm text-gray-500">Access your orders, addresses, and wishlist.</p>
          <Link to="/login" className="mt-6 inline-block rounded-2xl bg-[#228B22] px-7 py-3 text-sm font-bold text-white">
            Sign In
          </Link>
        </div>
      </div>
    )
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    try {
      const res = await authAPI.updateProfile(profileForm)
      updateUser(res.data)
      showToast('Profile updated!')
    } catch {
      showToast('Could not update profile.', 'error')
    }
  }

  const handleAddAddress = async (e) => {
    e.preventDefault()
    try {
      await authAPI.createAddress(newAddr)
      const r = await authAPI.getAddresses()
      setAddresses(r.data.results || r.data || [])
      setAddrModal(false)
      showToast('Address saved!')
    } catch {
      showToast('Could not save address.', 'error')
    }
  }

  const handleDeleteAddress = async (id) => {
    await authAPI.deleteAddress(id)
    setAddresses((prev) => prev.filter((a) => a.id !== id))
    showToast('Address removed', 'info')
  }

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'orders', label: 'My Orders', icon: Package },
    { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
    { id: 'wishlist', label: 'Wishlist', icon: Heart },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#123012]" style={{ fontFamily: 'var(--font-display)' }}>
          My Account
        </h1>
        <p className="text-sm text-gray-600 mt-1">{user?.email}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Tabs */}
        <aside className="lg:col-span-3 rounded-3xl bg-white p-3 border border-emerald-900/8 nf-card-shadow space-y-1">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setParams({ tab: tab.id })}
                className={`w-full flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition ${
                  active ? 'bg-[#228B22] text-white' : 'text-gray-700 hover:bg-[#F5FAF2]'
                }`}
              >
                <Icon className="h-4.5 w-4.5" />
                {tab.label}
              </button>
            )
          })}
        </aside>

        {/* Content */}
        <div className="lg:col-span-9">
          {activeTab === 'profile' && (
            <div className="rounded-3xl bg-white p-6 sm:p-8 border border-emerald-900/8 nf-card-shadow">
              <h2 className="text-xl font-bold text-[#172817] mb-5">Personal Information</h2>
              <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
                <div>
                  <label className="text-xs font-bold text-gray-600">Full Name</label>
                  <input
                    value={profileForm.full_name}
                    onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                    className="mt-1 w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-2.5 text-sm focus:border-[#228B22] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-600">Phone</label>
                  <input
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="mt-1 w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-2.5 text-sm focus:border-[#228B22] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-gray-600">Preferred Delivery Area</label>
                  <input
                    value={profileForm.preferred_location}
                    onChange={(e) => setProfileForm({ ...profileForm, preferred_location: e.target.value })}
                    className="mt-1 w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-2.5 text-sm focus:border-[#228B22] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2 pt-2">
                  <button type="submit" className="rounded-2xl bg-[#228B22] px-6 py-3 text-sm font-bold text-white hover:bg-[#165e16]">
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-4">
              {orders.length === 0 ? (
                <div className="rounded-3xl bg-white p-12 text-center border border-emerald-900/8">
                  <Package className="mx-auto h-10 w-10 text-gray-300" />
                  <p className="mt-3 font-bold text-[#172817]">No orders yet</p>
                  <Link to="/products" className="mt-4 inline-block rounded-2xl bg-[#228B22] px-6 py-2.5 text-sm font-bold text-white">
                    Shop Fresh Vegetables
                  </Link>
                </div>
              ) : (
                orders.map((order) => (
                  <div key={order.id} className="rounded-3xl bg-white p-5 border border-emerald-900/8 nf-card-shadow">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-base font-extrabold text-[#123012]">{order.order_number}</p>
                        <p className="text-xs text-gray-500">
                          {new Date(order.created_at).toLocaleString('en-IN')} • {order.items?.length || 0} item(s)
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            order.status === 'delivered'
                              ? 'bg-emerald-50 text-[#228B22]'
                              : order.status === 'cancelled'
                              ? 'bg-red-50 text-red-600'
                              : 'bg-amber-50 text-[#d97706]'
                          }`}
                        >
                          {order.status_display}
                        </span>
                        <span className="text-base font-extrabold text-[#172817]">
                          {formatCurrency(order.total_amount)}
                        </span>
                        <Link
                          to={`/track-order?order=${order.order_number}`}
                          className="rounded-xl bg-[#e7f4e4] px-3.5 py-2 text-xs font-bold text-[#165e16] hover:bg-[#228B22] hover:text-white transition"
                        >
                          Track
                        </Link>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'addresses' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-[#172817]">Saved Addresses</h2>
                <button
                  type="button"
                  onClick={() => setAddrModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-2xl bg-[#228B22] px-4 py-2.5 text-xs font-bold text-white"
                >
                  <Plus className="h-4 w-4" /> Add Address
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {addresses.map((addr) => (
                  <div key={addr.id} className="rounded-3xl bg-white p-5 border border-emerald-900/8 nf-card-shadow">
                    <div className="flex justify-between items-start">
                      <span className="rounded-full bg-[#e7f4e4] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#165e16]">
                        {addr.label} {addr.is_default ? '• Default' : ''}
                      </span>
                      <button type="button" onClick={() => handleDeleteAddress(addr.id)} className="text-gray-400 hover:text-red-500">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-2 font-bold text-sm text-[#172817]">{addr.recipient_name}</p>
                    <p className="text-xs text-gray-600 mt-1">{addr.street_address}</p>
                    <p className="text-xs text-gray-600">
                      {addr.city}, {addr.state} - {addr.pin_code}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">Phone: {addr.mobile_number}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'wishlist' && (
            <div>
              {wishlist.length === 0 ? (
                <div className="rounded-3xl bg-white p-12 text-center border border-emerald-900/8">
                  <Heart className="mx-auto h-10 w-10 text-gray-300" />
                  <p className="mt-3 font-bold text-[#172817]">Your wishlist is empty</p>
                  <button
                    type="button"
                    onClick={() => fetchWishlist()}
                    className="mt-2 text-xs text-gray-400"
                  >
                    Tap the heart icon on any vegetable to save it here.
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                  {wishlist.map((w, i) => (
                    <ProductCard key={w.id} product={w.product} index={i} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <Modal open={addrModal} onClose={() => setAddrModal(false)} title="Add New Address">
        <form onSubmit={handleAddAddress} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-gray-600">Label</label>
              <select
                value={newAddr.label}
                onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
                className="mt-1 w-full rounded-xl border border-emerald-900/15 px-3 py-2 text-sm"
              >
                <option value="home">Home</option>
                <option value="work">Work</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-600">Mobile</label>
              <input
                required
                value={newAddr.mobile_number}
                onChange={(e) => setNewAddr({ ...newAddr, mobile_number: e.target.value })}
                className="mt-1 w-full rounded-xl border border-emerald-900/15 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <input
            required
            placeholder="Recipient Name"
            value={newAddr.recipient_name}
            onChange={(e) => setNewAddr({ ...newAddr, recipient_name: e.target.value })}
            className="w-full rounded-xl border border-emerald-900/15 px-3 py-2 text-sm"
          />
          <textarea
            required
            rows={2}
            placeholder="Street Address, Flat/House No."
            value={newAddr.street_address}
            onChange={(e) => setNewAddr({ ...newAddr, street_address: e.target.value })}
            className="w-full rounded-xl border border-emerald-900/15 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              required
              placeholder="City"
              value={newAddr.city}
              onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
              className="rounded-xl border border-emerald-900/15 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="State"
              value={newAddr.state}
              onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
              className="rounded-xl border border-emerald-900/15 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="PIN Code"
              value={newAddr.pin_code}
              onChange={(e) => setNewAddr({ ...newAddr, pin_code: e.target.value })}
              className="rounded-xl border border-emerald-900/15 px-3 py-2 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-gray-700">
            <input
              type="checkbox"
              checked={newAddr.is_default}
              onChange={(e) => setNewAddr({ ...newAddr, is_default: e.target.checked })}
              className="accent-[#228B22]"
            />
            Set as default address
          </label>
          <button type="submit" className="w-full rounded-2xl bg-[#228B22] py-3 text-sm font-bold text-white">
            Save Address
          </button>
        </form>
      </Modal>
    </div>
  )
}

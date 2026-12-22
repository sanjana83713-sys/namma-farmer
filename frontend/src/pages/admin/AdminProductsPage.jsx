import { useEffect, useState } from 'react'
import { Edit2, Plus, Search, Trash2 } from 'lucide-react'
import Modal from '../../components/Modal'
import { useToast } from '../../context/ToastContext'
import { formatCurrency, getImageUrl } from '../../services/api'
import { categoryAPI, productAPI } from '../../services/endpoints'

const EMPTY_FORM = {
  name: '',
  sku: '',
  category: '',
  unit: '500 g',
  price: '',
  original_price: '',
  initial_stock: 40,
  description: '',
  origin_farm: 'Kolar Valley Farms, Karnataka',
  is_organic: false,
  is_featured: false,
  is_best_seller: false,
  is_special_offer: false,
  is_active: true,
}

export default function AdminProductsPage() {
  const { showToast } = useToast()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [imageFile, setImageFile] = useState(null)
  const [saving, setSaving] = useState(false)

  const loadAll = async () => {
    const [pRes, cRes] = await Promise.all([
      productAPI.list({ include_inactive: true, page_size: 100, search: search || undefined }),
      categoryAPI.list({ include_inactive: true }),
    ])
    setProducts(pRes.data.results || pRes.data || [])
    setCategories(cRes.data.results || cRes.data || [])
  }

  useEffect(() => {
    loadAll().catch(() => {})
  }, [search])

  const openCreate = () => {
    setEditing(null)
    setForm({ ...EMPTY_FORM, category: categories[0]?.id || '' })
    setImageFile(null)
    setModalOpen(true)
  }

  const openEdit = (p) => {
    setEditing(p)
    setForm({
      name: p.name,
      sku: p.sku,
      category: p.category,
      unit: p.unit,
      price: p.price,
      original_price: p.original_price,
      initial_stock: p.stock_quantity,
      description: p.description || '',
      origin_farm: p.origin_farm || 'Kolar Valley Farms, Karnataka',
      is_organic: !!p.is_organic,
      is_featured: !!p.is_featured,
      is_best_seller: !!p.is_best_seller,
      is_special_offer: !!p.is_special_offer,
      is_active: !!p.is_active,
    })
    setImageFile(null)
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const fd = new FormData()
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)))
      if (imageFile) fd.append('image', imageFile)
      if (editing) {
        await productAPI.update(editing.id, fd)
        showToast('Product updated!')
      } else {
        await productAPI.create(fd)
        showToast('New vegetable added!')
      }
      setModalOpen(false)
      await loadAll()
    } catch (err) {
      showToast(
        Object.values(err.response?.data || {}).flat().join(' ') || 'Save failed.',
        'error'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (p) => {
    if (!confirm(`Delete "${p.name}"?`)) return
    try {
      await productAPI.remove(p.id)
      showToast('Product deleted', 'info')
      await loadAll()
    } catch {
      showToast('Could not delete product (it may be linked to orders).', 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[#123012]">Vegetables & Products</h2>
          <p className="text-sm text-gray-500">Add, edit, price, and upload photos for catalog items</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-[#228B22] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#165e16]"
        >
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products or SKU..."
          className="w-full rounded-2xl border border-emerald-900/12 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#228B22] focus:outline-none"
        />
      </div>

      <div className="rounded-3xl bg-white border border-emerald-900/8 nf-card-shadow overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="border-b border-emerald-900/10 text-xs uppercase tracking-wider text-gray-500">
              <th className="p-4">Product</th>
              <th className="p-4">Category</th>
              <th className="p-4">Price</th>
              <th className="p-4">Stock</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-[#F5FAF2]/60">
                <td className="p-4 flex items-center gap-3">
                  <img
                    src={getImageUrl(p.image)}
                    alt={p.name}
                    className="h-12 w-12 rounded-xl object-cover bg-[#F5FAF2]"
                  />
                  <div>
                    <p className="font-bold text-[#172817]">{p.name}</p>
                    <p className="text-xs text-gray-500">{p.sku} • {p.unit}</p>
                  </div>
                </td>
                <td className="p-4 text-gray-600">{p.category_name}</td>
                <td className="p-4">
                  <span className="font-extrabold text-[#123012]">{formatCurrency(p.price)}</span>
                  {p.discount_percentage > 0 && (
                    <span className="ml-1.5 text-xs text-gray-400 line-through">
                      {formatCurrency(p.original_price)}
                    </span>
                  )}
                </td>
                <td className="p-4">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                      p.stock_quantity <= 10
                        ? 'bg-amber-50 text-[#d97706]'
                        : 'bg-emerald-50 text-[#228B22]'
                    }`}
                  >
                    {p.stock_quantity}
                  </span>
                </td>
                <td className="p-4">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                      p.is_active ? 'bg-emerald-50 text-[#228B22]' : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {p.is_active ? 'Active' : 'Hidden'}
                  </span>
                </td>
                <td className="p-4 text-right space-x-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="rounded-xl bg-[#e7f4e4] p-2 text-[#165e16] hover:bg-[#228B22] hover:text-white"
                    aria-label="Edit"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p)}
                    className="rounded-xl bg-red-50 p-2 text-red-600 hover:bg-red-600 hover:text-white"
                    aria-label="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add New Vegetable'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="text-xs font-bold text-gray-600">Product Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-emerald-900/15 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-600">SKU *</label>
              <input
                required
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="e.g. NF-VG-101"
                className="mt-1 w-full rounded-xl border border-emerald-900/15 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-600">Category *</label>
              <select
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1 w-full rounded-xl border border-emerald-900/15 px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-600">Unit *</label>
              <input
                required
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                placeholder="1 kg / 500 g / bunch"
                className="mt-1 w-full rounded-xl border border-emerald-900/15 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-600">Selling Price (₹) *</label>
              <input
                required
                type="number"
                step="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="mt-1 w-full rounded-xl border border-emerald-900/15 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-600">Original MRP (₹)</label>
              <input
                type="number"
                step="0.01"
                value={form.original_price}
                onChange={(e) => setForm({ ...form, original_price: e.target.value })}
                className="mt-1 w-full rounded-xl border border-emerald-900/15 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-600">Stock Quantity</label>
              <input
                type="number"
                min="0"
                value={form.initial_stock}
                onChange={(e) => setForm({ ...form, initial_stock: e.target.value })}
                className="mt-1 w-full rounded-xl border border-emerald-900/15 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-600">Product Image</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                className="mt-1 w-full rounded-xl border border-emerald-900/15 px-3 py-1.5 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-gray-600">Description *</label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 w-full rounded-xl border border-emerald-900/15 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-4 text-xs font-semibold text-gray-700">
            {[
              ['is_organic', 'Organic'],
              ['is_featured', 'Featured'],
              ['is_best_seller', 'Best Seller'],
              ['is_special_offer', 'Special Offer'],
              ['is_active', 'Active'],
            ].map(([k, label]) => (
              <label key={k} className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={!!form[k]}
                  onChange={(e) => setForm({ ...form, [k]: e.target.checked })}
                  className="accent-[#228B22]"
                />
                {label}
              </label>
            ))}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-2xl bg-[#228B22] py-3 text-sm font-bold text-white hover:bg-[#165e16] disabled:opacity-50"
          >
            {saving ? 'Saving...' : editing ? 'Update Product' : 'Create Product'}
          </button>
        </form>
      </Modal>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Filter, Leaf, Search, SlidersHorizontal, X } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { categoryAPI, productAPI } from '../services/endpoints'

const SORT_OPTIONS = [
  { value: '-popularity_score', label: 'Popularity' },
  { value: 'price', label: 'Price: Low to High' },
  { value: '-price', label: 'Price: High to Low' },
  { value: '-average_rating', label: 'Highest Rated' },
  { value: '-created_at', label: 'Newest Arrivals' },
]

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showMobileFilter, setShowMobileFilter] = useState(false)

  const category = searchParams.get('category') || ''
  const search = searchParams.get('search') || ''
  const ordering = searchParams.get('ordering') || '-popularity_score'
  const organic = searchParams.get('organic') === 'true'
  const inStock = searchParams.get('in_stock') === 'true'
  const specialOffer = searchParams.get('special_offer') === 'true'
  const bestSeller = searchParams.get('best_seller') === 'true'
  const maxPrice = searchParams.get('max_price') || ''

  const [localSearch, setLocalSearch] = useState(search)

  useEffect(() => {
    setLocalSearch(search)
  }, [search])

  useEffect(() => {
    categoryAPI.list().then((res) => setCategories(res.data.results || res.data || [])).catch(() => {})
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    const params = { ordering, page_size: 40 }
    if (category) params.category = category
    if (search) params.search = search
    if (organic) params.organic = true
    if (inStock) params.in_stock = true
    if (specialOffer) params.special_offer = true
    if (bestSeller) params.best_seller = true
    if (maxPrice) params.max_price = maxPrice

    productAPI
      .list(params)
      .then((res) => {
        if (active) setProducts(res.data.results || res.data || [])
      })
      .catch(() => {
        if (active) setProducts([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [category, search, ordering, organic, inStock, specialOffer, bestSeller, maxPrice])

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value === '' || value === false || value === null) next.delete(key)
    else next.set(key, String(value))
    setSearchParams(next)
  }

  const clearAllFilters = () => {
    setLocalSearch('')
    setSearchParams({})
  }

  const activeCategoryName = categories.find((c) => c.slug === category)?.name

  const FilterPanel = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#172817] flex items-center gap-2">
          <Filter className="h-4 w-4 text-[#228B22]" /> Filters
        </h3>
        <button
          type="button"
          onClick={clearAllFilters}
          className="text-xs font-bold text-[#FF9800] hover:underline"
        >
          Reset All
        </button>
      </div>

      {/* Categories */}
      <div>
        <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">
          Categories
        </h4>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => updateParam('category', '')}
            className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold transition ${
              !category ? 'bg-[#228B22] text-white' : 'text-gray-700 hover:bg-[#F5FAF2]'
            }`}
          >
            <span>All Vegetables</span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateParam('category', cat.slug)}
              className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold transition ${
                category === cat.slug
                  ? 'bg-[#228B22] text-white'
                  : 'text-gray-700 hover:bg-[#F5FAF2]'
              }`}
            >
              <span className="truncate">{cat.name}</span>
              <span className="text-xs opacity-75">{cat.product_count}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Price cap */}
      <div>
        <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">
          Max Price {maxPrice ? `— ₹${maxPrice}` : ''}
        </h4>
        <input
          type="range"
          min="20"
          max="250"
          step="10"
          value={maxPrice || 250}
          onChange={(e) => updateParam('max_price', e.target.value === '250' ? '' : e.target.value)}
          className="w-full accent-[#228B22]"
        />
        <div className="flex justify-between text-[11px] text-gray-500 mt-1">
          <span>₹20</span>
          <span>₹120</span>
          <span>₹250+</span>
        </div>
      </div>

      {/* Toggles */}
      <div className="space-y-3 pt-2 border-t border-emerald-900/10">
        {[
          { key: 'organic', label: 'Organic Only', value: organic },
          { key: 'in_stock', label: 'In Stock Only', value: inStock },
          { key: 'special_offer', label: 'Special Offers', value: specialOffer },
          { key: 'best_seller', label: 'Best Sellers', value: bestSeller },
        ].map((item) => (
          <label key={item.key} className="flex items-center gap-2.5 text-sm font-medium text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={item.value}
              onChange={(e) => updateParam(item.key, e.target.checked)}
              className="h-4 w-4 rounded border-emerald-300 accent-[#228B22]"
            />
            {item.label}
          </label>
        ))}
      </div>
    </div>
  )

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#228B22]">
            Farm-Direct Marketplace
          </p>
          <h1
            className="text-3xl font-bold text-[#123012] mt-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {activeCategoryName ||
              (organic
                ? 'Organic Harvest'
                : specialOffer
                ? "Today's Special Offers"
                : bestSeller
                ? 'Best-Selling Vegetables'
                : 'Fresh Vegetables & Fruits')}
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Showing {products.length} fresh item{products.length === 1 ? '' : 's'}
            {search ? ` for "${search}"` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              updateParam('search', localSearch.trim())
            }}
            className="relative"
          >
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search in catalog..."
              className="rounded-2xl border border-emerald-900/12 bg-white pl-9 pr-4 py-2 text-sm focus:border-[#228B22] focus:outline-none w-52"
            />
          </form>

          <select
            value={ordering}
            onChange={(e) => updateParam('ordering', e.target.value)}
            className="rounded-2xl border border-emerald-900/12 bg-white px-4 py-2 text-sm font-semibold text-[#172817] focus:border-[#228B22] focus:outline-none"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                Sort: {o.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowMobileFilter(true)}
            className="lg:hidden inline-flex items-center gap-1.5 rounded-2xl bg-[#228B22] px-4 py-2 text-sm font-bold text-white"
          >
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </button>
        </div>
      </div>

      <div className="flex gap-8 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 sticky top-24 rounded-3xl bg-white p-5 border border-emerald-900/8 nf-card-shadow">
          <FilterPanel />
        </aside>

        {/* Product Grid */}
        <div className="flex-1 min-w-0">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-80 rounded-3xl bg-white/70 animate-pulse" />
              ))}
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {products.map((p, idx) => (
                <ProductCard key={p.id} product={p} index={idx} />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl bg-white p-14 text-center border border-emerald-900/8 nf-card-shadow">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#e7f4e4] text-[#228B22]">
                <Leaf className="h-8 w-8" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-[#172817]">No vegetables matched your filters</h3>
              <p className="mt-1 text-sm text-gray-500">
                Try clearing some filters or searching for another item.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-5 rounded-2xl bg-[#228B22] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#165e16]"
              >
                Show All Products
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {showMobileFilter && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div className="fixed inset-0 bg-black/45" onClick={() => setShowMobileFilter(false)} />
          <div className="relative z-10 w-80 max-w-full bg-white h-full p-5 overflow-y-auto shadow-2xl">
            <div className="flex justify-end mb-2">
              <button type="button" onClick={() => setShowMobileFilter(false)} className="p-2 text-gray-500">
                <X className="h-5 w-5" />
              </button>
            </div>
            <FilterPanel />
          </div>
        </div>
      )}
    </div>
  )
}

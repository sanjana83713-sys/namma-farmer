import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { authAPI } from '../services/endpoints'
import { useToast } from './ToastContext'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const { showToast } = useToast()
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('nf_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState(true)
  const [wishlistIds, setWishlistIds] = useState(() => new Set())
  const [location, setLocationState] = useState(
    () => localStorage.getItem('nf_location') || 'Indiranagar, Bengaluru'
  )

  const setLocation = useCallback((loc) => {
    setLocationState(loc)
    localStorage.setItem('nf_location', loc)
  }, [])

  const fetchWishlist = useCallback(async () => {
    const token = localStorage.getItem('nf_access_token')
    if (!token) {
      setWishlistIds(new Set())
      return
    }
    try {
      const res = await authAPI.getWishlist()
      const ids = new Set((res.data || []).map((item) => item.product?.id))
      setWishlistIds(ids)
    } catch {
      // silent
    }
  }, [])

  const hydrateUser = useCallback(async () => {
    const token = localStorage.getItem('nf_access_token')
    if (!token) {
      setUser(null)
      setWishlistIds(new Set())
      setLoading(false)
      return
    }
    try {
      const res = await authAPI.getProfile()
      setUser(res.data)
      localStorage.setItem('nf_user', JSON.stringify(res.data))
      if (res.data.preferred_location) {
        setLocation(res.data.preferred_location)
      }
      await fetchWishlist()
    } catch {
      localStorage.removeItem('nf_access_token')
      localStorage.removeItem('nf_refresh_token')
      localStorage.removeItem('nf_user')
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [fetchWishlist, setLocation])

  useEffect(() => {
    hydrateUser()
    const onLogout = () => {
      setUser(null)
      setWishlistIds(new Set())
    }
    window.addEventListener('nf:logout', onLogout)
    return () => window.removeEventListener('nf:logout', onLogout)
  }, [hydrateUser])

  const login = async (email, password) => {
    const res = await authAPI.login({ email, password })
    const { access, refresh, user: userData } = res.data
    localStorage.setItem('nf_access_token', access)
    localStorage.setItem('nf_refresh_token', refresh)
    localStorage.setItem('nf_user', JSON.stringify(userData))
    setUser(userData)
    if (userData.preferred_location) setLocation(userData.preferred_location)
    await fetchWishlist()
    window.dispatchEvent(new Event('nf:auth-changed'))
    showToast(`Welcome back, ${userData.full_name.split(' ')[0]}!`)
    return userData
  }

  const register = async (payload) => {
    const res = await authAPI.register(payload)
    const { access, refresh, user: userData } = res.data
    localStorage.setItem('nf_access_token', access)
    localStorage.setItem('nf_refresh_token', refresh)
    localStorage.setItem('nf_user', JSON.stringify(userData))
    setUser(userData)
    window.dispatchEvent(new Event('nf:auth-changed'))
    showToast(`Welcome to Namma Farmer, ${userData.full_name.split(' ')[0]}!`)
    return userData
  }

  const logout = async () => {
    const refresh = localStorage.getItem('nf_refresh_token')
    try {
      if (refresh) await authAPI.logout(refresh)
    } catch {
      // ignore
    }
    localStorage.removeItem('nf_access_token')
    localStorage.removeItem('nf_refresh_token')
    localStorage.removeItem('nf_user')
    setUser(null)
    setWishlistIds(new Set())
    window.dispatchEvent(new Event('nf:logout'))
    showToast('You have been logged out.', 'info')
  }

  const toggleWishlist = async (productId) => {
    if (!user) {
      showToast('Please sign in to save items to your wishlist.', 'info')
      return false
    }
    try {
      const res = await authAPI.toggleWishlist(productId)
      setWishlistIds((prev) => {
        const next = new Set(prev)
        if (res.data.wishlisted) next.add(productId)
        else next.delete(productId)
        return next
      })
      showToast(
        res.data.wishlisted ? 'Added to your wishlist!' : 'Removed from wishlist',
        'success'
      )
      return res.data.wishlisted
    } catch {
      showToast('Could not update wishlist.', 'error')
      return null
    }
  }

  const updateUser = (updated) => {
    setUser(updated)
    localStorage.setItem('nf_user', JSON.stringify(updated))
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        isAdmin: !!(user?.is_admin || user?.role === 'admin'),
        location,
        setLocation,
        wishlistIds,
        fetchWishlist,
        toggleWishlist,
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

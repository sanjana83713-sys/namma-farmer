import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { cartAPI } from '../services/endpoints'
import { useAuth } from './AuthContext'
import { useToast } from './ToastContext'

const CartContext = createContext(null)

const FREE_DELIVERY_THRESHOLD = 499
const STANDARD_DELIVERY = 39

function computeGuestCart(items) {
  const subtotal = items.reduce((sum, i) => sum + Number(i.product.price) * i.quantity, 0)
  const total_items = items.reduce((sum, i) => sum + i.quantity, 0)
  const delivery_charge = subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY
  return {
    items,
    total_items,
    subtotal: subtotal.toFixed(2),
    delivery_charge: delivery_charge.toFixed(2),
    free_delivery_threshold: FREE_DELIVERY_THRESHOLD.toFixed(2),
    total_amount: (subtotal + delivery_charge).toFixed(2),
  }
}

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth()
  const { showToast } = useToast()
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('nf_guest_cart')
      return computeGuestCart(saved ? JSON.parse(saved) : [])
    } catch {
      return computeGuestCart([])
    }
  })
  const [cartOpen, setCartOpen] = useState(false)
  const [appliedCoupon, setAppliedCoupon] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const syncGuestToServer = useCallback(async () => {
    try {
      const saved = localStorage.getItem('nf_guest_cart')
      const guestItems = saved ? JSON.parse(saved) : []
      if (guestItems.length > 0) {
        for (const gi of guestItems) {
          await cartAPI.addItem(gi.product.id, gi.quantity).catch(() => {})
        }
        localStorage.removeItem('nf_guest_cart')
      }
    } catch {
      // silent
    }
  }, [])

  const fetchCart = useCallback(async () => {
    if (!localStorage.getItem('nf_access_token')) {
      try {
        const saved = localStorage.getItem('nf_guest_cart')
        setCart(computeGuestCart(saved ? JSON.parse(saved) : []))
      } catch {
        setCart(computeGuestCart([]))
      }
      return
    }
    try {
      const res = await cartAPI.get()
      setCart(res.data)
    } catch {
      // silent
    }
  }, [])

  useEffect(() => {
    if (isAuthenticated) {
      syncGuestToServer().then(fetchCart)
    } else {
      fetchCart()
    }
  }, [isAuthenticated, syncGuestToServer, fetchCart])

  useEffect(() => {
    const onLogout = () => {
      setCart(computeGuestCart([]))
      setAppliedCoupon(null)
    }
    const onAuthChanged = () => {
      syncGuestToServer().then(fetchCart)
    }
    window.addEventListener('nf:logout', onLogout)
    window.addEventListener('nf:auth-changed', onAuthChanged)
    return () => {
      window.removeEventListener('nf:logout', onLogout)
      window.removeEventListener('nf:auth-changed', onAuthChanged)
    }
  }, [fetchCart, syncGuestToServer])

  const addToCart = async (product, quantity = 1, openDrawer = false) => {
    setBusyId(product.id)
    try {
      if (isAuthenticated) {
        const res = await cartAPI.addItem(product.id, quantity)
        setCart(res.data)
      } else {
        const existing = [...cart.items]
        const idx = existing.findIndex((i) => i.product.id === product.id)
        if (idx >= 0) {
          existing[idx] = {
            ...existing[idx],
            quantity: existing[idx].quantity + quantity,
            line_total: (Number(product.price) * (existing[idx].quantity + quantity)).toFixed(2),
          }
        } else {
          existing.push({
            id: `guest-${product.id}`,
            product,
            quantity,
            line_total: (Number(product.price) * quantity).toFixed(2),
          })
        }
        localStorage.setItem('nf_guest_cart', JSON.stringify(existing))
        setCart(computeGuestCart(existing))
      }
      showToast(`${product.name} added to cart`)
      if (openDrawer) setCartOpen(true)
      return true
    } catch (err) {
      showToast(err.response?.data?.detail || 'Could not add item to cart.', 'error')
      return false
    } finally {
      setBusyId(null)
    }
  }

  const updateQuantity = async (itemId, quantity) => {
    setBusyId(itemId)
    try {
      if (isAuthenticated) {
        const res = await cartAPI.updateItem(itemId, quantity)
        setCart(res.data)
      } else {
        let updated = cart.items.map((i) =>
          i.id === itemId
            ? {
                ...i,
                quantity,
                line_total: (Number(i.product.price) * quantity).toFixed(2),
              }
            : i
        )
        if (quantity <= 0) updated = updated.filter((i) => i.id !== itemId)
        localStorage.setItem('nf_guest_cart', JSON.stringify(updated))
        setCart(computeGuestCart(updated))
      }
    } catch (err) {
      showToast(err.response?.data?.detail || 'Could not update quantity.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  const removeItem = async (itemId) => {
    setBusyId(itemId)
    try {
      if (isAuthenticated) {
        const res = await cartAPI.removeItem(itemId)
        setCart(res.data)
      } else {
        const updated = cart.items.filter((i) => i.id !== itemId)
        localStorage.setItem('nf_guest_cart', JSON.stringify(updated))
        setCart(computeGuestCart(updated))
      }
      showToast('Item removed from cart', 'info')
    } catch {
      showToast('Could not remove item.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  const clearCart = async () => {
    if (isAuthenticated) {
      await cartAPI.clear().catch(() => {})
    }
    localStorage.removeItem('nf_guest_cart')
    setCart(computeGuestCart([]))
    setAppliedCoupon(null)
  }

  const getCartItemForProduct = (productId) =>
    cart.items.find((i) => i.product?.id === productId) || null

  return (
    <CartContext.Provider
      value={{
        cart,
        cartOpen,
        setCartOpen,
        appliedCoupon,
        setAppliedCoupon,
        busyId,
        fetchCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        getCartItemForProduct,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  return useContext(CartContext)
}

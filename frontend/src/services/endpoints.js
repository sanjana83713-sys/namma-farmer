import api from './api'

export const authAPI = {
  login: (data) => api.post('/auth/login/', data),
  register: (data) => api.post('/auth/register/', data),
  logout: (refresh) => api.post('/auth/logout/', { refresh }),
  getProfile: () => api.get('/auth/profile/'),
  updateProfile: (data) => api.patch('/auth/profile/', data),
  changePassword: (data) => api.post('/auth/change-password/', data),
  forgotPassword: (email) => api.post('/auth/forgot-password/', { email }),
  resetPassword: (data) => api.post('/auth/reset-password/', data),
  getAddresses: () => api.get('/auth/addresses/'),
  createAddress: (data) => api.post('/auth/addresses/', data),
  updateAddress: (id, data) => api.patch(`/auth/addresses/${id}/`, data),
  deleteAddress: (id) => api.delete(`/auth/addresses/${id}/`),
  getWishlist: () => api.get('/auth/wishlist/'),
  toggleWishlist: (product_id) => api.post('/auth/wishlist/toggle/', { product_id }),
  getAdminCustomers: (params) => api.get('/auth/admin/customers/', { params }),
}

export const categoryAPI = {
  list: (params) => api.get('/categories/', { params }),
  create: (data) => api.post('/categories/', data),
  update: (id, data) => api.patch(`/categories/${id}/`, data),
  remove: (id) => api.delete(`/categories/${id}/`),
}

export const productAPI = {
  list: (params) => api.get('/products/', { params }),
  detail: (slugOrId) => api.get(`/products/${slugOrId}/`),
  create: (data) => api.post('/products/', data),
  update: (id, data) => api.patch(`/products/${id}/`, data),
  remove: (id) => api.delete(`/products/${id}/`),
}

export const cartAPI = {
  get: () => api.get('/cart/'),
  addItem: (product_id, quantity = 1) => api.post('/cart/items/', { product_id, quantity }),
  updateItem: (itemId, quantity) => api.patch(`/cart/items/${itemId}/`, { quantity }),
  removeItem: (itemId) => api.delete(`/cart/items/${itemId}/`),
  clear: () => api.delete('/cart/'),
}

export const couponAPI = {
  available: () => api.get('/coupons/available/'),
  validate: (code, subtotal) => api.post('/coupons/validate/', { code, subtotal }),
  list: () => api.get('/coupons/'),
  create: (data) => api.post('/coupons/', data),
  update: (id, data) => api.patch(`/coupons/${id}/`, data),
  remove: (id) => api.delete(`/coupons/${id}/`),
}

export const orderAPI = {
  list: (params) => api.get('/orders/', { params }),
  detail: (id) => api.get(`/orders/${id}/`),
  create: (data) => api.post('/orders/', data),
  cancel: (id, reason) => api.post(`/orders/${id}/cancel/`, { reason }),
  track: (orderNumber) => api.get(`/orders/track/${orderNumber}/`),
  updateStatus: (id, status, note) => api.post(`/orders/${id}/update-status/`, { status, note }),
}

export const paymentAPI = {
  createRazorpayOrder: (order_id) => api.post('/payments/razorpay/create-order/', { order_id }),
  verifyRazorpay: (data) => api.post('/payments/razorpay/verify/', data),
  listRecords: (params) => api.get('/payments/records/', { params }),
}

export const reviewAPI = {
  list: (params) => api.get('/reviews/', { params }),
  create: (data) => api.post('/reviews/', data),
  remove: (id) => api.delete(`/reviews/${id}/`),
}

export const inventoryAPI = {
  list: (params) => api.get('/inventory/', { params }),
  alerts: () => api.get('/inventory/alerts/'),
  adjust: (id, data) => api.post(`/inventory/${id}/adjust/`, data),
  transactions: (id) => api.get(`/inventory/${id}/transactions/`),
}

export const adminAPI = {
  analytics: () => api.get('/admin/analytics/'),
}

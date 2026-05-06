const API_BASE = import.meta.env.VITE_API_BASE || '';

function authHeaders(token) {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new Error(data?.error || `Request failed: ${res.status}`);
  }
  return data;
}

export const api = {
  getProducts: () => request('/api/products'),
  getCategories: () => request('/api/categories'),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),
  registerSendOtp: (payload) => request('/api/auth/register/send-otp', { method: 'POST', body: payload }),
  registerVerify: (payload) => request('/api/auth/register/verify', { method: 'POST', body: payload }),
  checkoutGuestSendOtp: (payload) => request('/api/checkout/guest/send-otp', { method: 'POST', body: payload }),
  checkoutGuestVerifyOtp: (payload) => request('/api/checkout/guest/verify-otp', { method: 'POST', body: payload }),
  getCart: (token) => request('/api/cart', { token }),
  mergeCart: (token, items) =>
    request('/api/cart/merge', { method: 'POST', token, body: { items } }),
  addCartItem: (token, line) => request('/api/cart/items', { method: 'POST', token, body: line }),
  setCartItemQty: (token, productId, variantId, quantity) =>
    request(`/api/cart/items/${productId}/${variantId}`, {
      method: 'PATCH',
      token,
      body: { quantity },
    }),
  removeCartItem: (token, productId, variantId) =>
    request(`/api/cart/items/${productId}/${variantId}`, { method: 'DELETE', token }),
  getWishlist: (token) => request('/api/wishlist', { token }),
  addWishlist: (token, productId) =>
    request('/api/wishlist/items', { method: 'POST', token, body: { productId } }),
  removeWishlist: (token, productId) =>
    request(`/api/wishlist/items/${productId}`, { method: 'DELETE', token }),
  createOrder: (token, payload) => request('/api/orders', { method: 'POST', token, body: payload }),
  createGuestOrder: (guestCheckoutToken, payload) =>
    request('/api/orders/guest', { method: 'POST', token: guestCheckoutToken, body: payload }),
  listMyOrders: (token, { page = 1, limit = 40 } = {}) =>
    request(`/api/orders?page=${page}&limit=${limit}`, { token }),
  getAddresses: (token) => request('/api/addresses', { token }),
  createAddress: (token, body) => request('/api/addresses', { method: 'POST', token, body }),
  deleteAddress: (token, id) => request(`/api/addresses/${id}`, { method: 'DELETE', token }),
  validateCoupon: (code, subtotal) =>
    request(
      `/api/coupons/validate?code=${encodeURIComponent(code)}&subtotal=${encodeURIComponent(String(subtotal ?? ''))}`,
      {}
    ),
  /** AI shopping assistant — no auth required */
  chat: (body) => request('/api/chat', { method: 'POST', body }),

  getProduct: (idOrSlug) => request(`/api/products/${encodeURIComponent(idOrSlug)}`),
  getReviewsForProduct: (productId) =>
    request(`/api/reviews/product/${encodeURIComponent(productId)}`),
  createReview: (token, body) => request('/api/reviews', { method: 'POST', token, body }),

  adminGetProducts: (token, { page = 1, limit = 100, isActive } = {}) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (isActive !== undefined) params.set('isActive', String(isActive));
    return request(`/api/admin/products?${params.toString()}`, { token });
  },
  adminGetProduct: (token, id) => request(`/api/admin/products/${encodeURIComponent(id)}`, { token }),
  adminCreateProduct: (token, body) => request('/api/admin/products', { method: 'POST', token, body }),
  adminUpdateProduct: (token, id, body) => request(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'PATCH', token, body }),
  adminDeleteProduct: (token, id) => request(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE', token }),

  adminGetCategories: (token, { page = 1, limit = 100, isActive } = {}) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (isActive !== undefined) params.set('isActive', String(isActive));
    return request(`/api/admin/categories?${params.toString()}`, { token });
  },
  adminCreateCategory: (token, body) => request('/api/admin/categories', { method: 'POST', token, body }),
  adminUpdateCategory: (token, id, body) => request(`/api/admin/categories/${encodeURIComponent(id)}`, { method: 'PATCH', token, body }),
  adminDeleteCategory: (token, id) => request(`/api/admin/categories/${encodeURIComponent(id)}`, { method: 'DELETE', token }),

  adminListOrders: (token, { page = 1, limit = 100 } = {}) =>
    request(`/api/admin/orders?page=${page}&limit=${limit}`, { token }),
  adminPatchOrder: (token, id, body) => request(`/api/admin/orders/${encodeURIComponent(id)}`, { method: 'PATCH', token, body }),

  adminListUsers: (token, { page = 1, limit = 100, role } = {}) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (role) params.set('role', role);
    return request(`/api/users?${params.toString()}`, { token });
  },
  adminPatchUser: (token, id, body) => request(`/api/users/${encodeURIComponent(id)}`, { method: 'PATCH', token, body }),
};

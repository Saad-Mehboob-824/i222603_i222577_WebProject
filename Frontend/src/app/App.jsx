import { useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../shared/api/api';
import Navbar from '../shared/ui/Navbar/Navbar';
import Footer from '../shared/ui/Footer/Footer';
import ChatAssistant from '../shared/ui/ChatAssistant/ChatAssistant';
import CheckoutPage from '../Feature/Checkout/pages/CheckoutPage/CheckoutPage.jsx';
import HomePage from '../Feature/Dashboard/pages/HomePage/HomePage.jsx';
import ProductPage from '../Feature/Dashboard/pages/ProductPage/ProductPage.jsx';
import WishlistPage from '../Feature/Wishlist/pages/WishlistPage/WishlistPage.jsx';
import OrdersPage from '../Feature/Orders/pages/OrdersPage/OrdersPage.jsx';
import LoginPage from '../Feature/Login/pages/LoginPage/LoginPage.jsx';
import SignupPage from '../Feature/Signup/pages/SignupPage/SignupPage.jsx';
import AdminLayout from '../Feature/Admin/AdminLayout.jsx';
import AdminDashboardPage from '../Feature/Admin/pages/AdminDashboardPage/AdminDashboardPage.jsx';
import AdminProductsPage from '../Feature/Admin/pages/AdminProductsPage/AdminProductsPage.jsx';
import AdminCategoriesPage from '../Feature/Admin/pages/AdminCategoriesPage/AdminCategoriesPage.jsx';
import AdminOrdersPage from '../Feature/Admin/pages/AdminOrdersPage/AdminOrdersPage.jsx';
import AdminUsersPage from '../Feature/Admin/pages/AdminUsersPage/AdminUsersPage.jsx';
import { getDefaultVariant, normalizeCartItems } from '../Feature/Checkout/lib/cart.js';
import '../App.css';

const GUEST_CART_KEY = 'gb_guest_cart';
const GUEST_WISHLIST_KEY = 'gb_guest_wishlist';
const GUEST_ORDERS_KEY = 'gb_guest_orders';
const AUTH_KEY = 'gb_auth';

function readGuestOrders() {
  try {
    const raw = localStorage.getItem(GUEST_ORDERS_KEY);
    const arr = JSON.parse(raw || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function ProductRoute({
  products,
  wishlist,
  addToCart,
  toggleWishlist,
  token,
  authUser,
  mergeProductIntoList,
  onNotifyError,
}) {
  const { productId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const product = products.find((p) => String(p._id) === String(productId));
  if (!product) return <Navigate to="/" replace />;
  return (
    <ProductPage
      product={product}
      allProducts={products}
      wishlist={wishlist}
      onBack={() => navigate('/')}
      onAddToCart={addToCart}
      onToggleWishlist={toggleWishlist}
      onOpenProduct={(id) => navigate(`/product/${id}`)}
      token={token}
      authUser={authUser}
      onSignInRequired={() => navigate('/login', { state: { from: location } })}
      onProductUpdated={mergeProductIntoList}
      onNotifyError={onNotifyError}
    />
  );
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [auth, setAuth] = useState(() => {
    const raw = localStorage.getItem(AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  });
  const [appError, setAppError] = useState('');
  const [guestOrders, setGuestOrders] = useState(readGuestOrders);

  const token = auth?.token || null;

  function mergeProductIntoList(updated) {
    setProducts((prev) =>
      prev.map((p) => (String(p._id) === String(updated._id) ? { ...p, ...updated } : p))
    );
  }

  useEffect(() => {
    setAppError('');
  }, [location.pathname]);

  useEffect(() => {
    (async () => {
      try {
        const [p, c] = await Promise.all([api.getProducts(), api.getCategories()]);
        setProducts(p.data || []);
        setCategories(c || []);
      } catch (err) {
        setAppError(err.message);
      }
    })();
  }, []);

  useEffect(() => {
    if (!token) {
      // Keep guest session state in sync after auth changes.
      /* eslint-disable react-hooks/set-state-in-effect -- hydrate guest cart/wishlist from storage */
      setCart(JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]'));
      setWishlist(JSON.parse(localStorage.getItem(GUEST_WISHLIST_KEY) || '[]'));
      setGuestOrders(readGuestOrders());
      /* eslint-enable react-hooks/set-state-in-effect */
      return;
    }

    (async () => {
      try {
        const guestCart = JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]');
        if (guestCart.length) {
          await api.mergeCart(token, guestCart);
          localStorage.removeItem(GUEST_CART_KEY);
        }
        const [serverCart, serverWishlist] = await Promise.all([api.getCart(token), api.getWishlist(token)]);
        setCart(normalizeCartItems(serverCart.items || []));
        setWishlist((serverWishlist.items || []).map((x) => x.productId?._id || x.productId));
      } catch (err) {
        setAppError(err.message);
      }
    })();
  }, [token]);

  useEffect(() => {
    if (!token) localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cart));
  }, [cart, token]);

  useEffect(() => {
    if (!token) localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(wishlist));
  }, [wishlist, token]);

  function saveAuth(data) {
    const value = { token: data.token, user: data.user };
    setAuth(value);
    localStorage.setItem(AUTH_KEY, JSON.stringify(value));
  }

  function logout() {
    setAuth(null);
    localStorage.removeItem(AUTH_KEY);
    setGuestOrders(readGuestOrders());
    navigate('/');
  }

  function appendGuestOrder(order) {
    if (!order) return;
    const id = order._id != null ? String(order._id) : '';
    setGuestOrders((prev) => {
      const withoutDup = id ? prev.filter((o) => String(o._id) !== id) : prev;
      const next = [order, ...withoutDup];
      localStorage.setItem(GUEST_ORDERS_KEY, JSON.stringify(next));
      return next;
    });
  }

  const filteredProducts = useMemo(() => {
    const q = search.toLowerCase();
    return products.filter((p) => {
      const byCategory = category === 'all' ? true : p.categoryId === category;
      const bySearch =
        !q || p.name?.toLowerCase().includes(q) || p.brand?.toLowerCase().includes(q);
      return byCategory && bySearch;
    });
  }, [products, category, search]);

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  async function addToCart(product, providedVariant, quantityToAdd = 1) {
    const variant = providedVariant || getDefaultVariant(product);
    if (!variant) return;
    const existing = cart.find((x) => x.productId === product._id && x.variantId === variant.variantId);
    const nextQty = (existing?.quantity || 0) + quantityToAdd;
    const line = {
      productId: product._id,
      variantId: variant.variantId,
      quantity: quantityToAdd,
      name: product.name,
      image: product.images?.[0] || '',
      price: variant.price,
      size: variant.size || '',
      color: variant.color || '',
    };

    if (!token) {
      if (existing) {
        setCart((prev) =>
          prev.map((x) =>
            x.productId === line.productId && x.variantId === line.variantId
              ? { ...x, quantity: nextQty }
              : x
          )
        );
      } else {
        setCart((prev) => [...prev, line]);
      }
      return;
    }

    try {
      if (existing) {
        await api.setCartItemQty(token, line.productId, line.variantId, nextQty);
      } else {
        await api.addCartItem(token, line);
      }
      const latest = await api.getCart(token);
      setCart(normalizeCartItems(latest.items || []));
    } catch (err) {
      setAppError(err.message);
    }
  }

  async function setQty(item, nextQty) {
    if (nextQty < 1) return removeLine(item);
    if (!token) {
      setCart((prev) =>
        prev.map((x) =>
          x.productId === item.productId && x.variantId === item.variantId
            ? { ...x, quantity: nextQty }
            : x
        )
      );
      return;
    }
    try {
      await api.setCartItemQty(token, item.productId, item.variantId, nextQty);
      const latest = await api.getCart(token);
      setCart(normalizeCartItems(latest.items || []));
    } catch (err) {
      setAppError(err.message);
    }
  }

  async function removeLine(item) {
    if (!token) {
      setCart((prev) =>
        prev.filter((x) => !(x.productId === item.productId && x.variantId === item.variantId))
      );
      return;
    }
    try {
      await api.removeCartItem(token, item.productId, item.variantId);
      const latest = await api.getCart(token);
      setCart(normalizeCartItems(latest.items || []));
    } catch (err) {
      setAppError(err.message);
    }
  }

  async function toggleWishlist(productId) {
    const exists = wishlist.includes(productId);
    if (!token) {
      setWishlist((prev) => (exists ? prev.filter((x) => x !== productId) : [...prev, productId]));
      return;
    }
    try {
      if (exists) await api.removeWishlist(token, productId);
      else await api.addWishlist(token, productId);
      const latest = await api.getWishlist(token);
      setWishlist((latest.items || []).map((x) => x.productId?._id || x.productId));
    } catch (err) {
      setAppError(err.message);
    }
  }

  async function checkout(e, { guestCheckoutToken } = {}) {
    e.preventDefault();
    if (!token && !guestCheckoutToken) {
      setAppError('Please verify your email to place the order.');
      return;
    }

    const form = new FormData(e.currentTarget);
    const paymentMap = {
      cod: 'COD',
      card: 'card',
      easypaisa: 'easypaisa',
      jazzcash: 'jazzcash',
    };

    const shipLabel = form.get('addressLabel') || 'Home';
    const shippingPayload = {
      label: ['Home', 'Work', 'Other'].includes(shipLabel) ? shipLabel : 'Home',
      fullName: form.get('fullName'),
      phone: form.get('phone'),
      line1: form.get('line1'),
      line2: form.get('line2') || '',
      city: form.get('city'),
      province: form.get('province'),
      postalCode: form.get('postalCode') || '',
      country: 'PK',
    };
    const paymentMethod = paymentMap[form.get('paymentMethod')];
    const deliverySlot = (form.get('deliverySlot') || '').trim();
    const notes = form.get('notes') || '';
    const couponCode = (form.get('couponCode') || '').trim();

    const items = cart.map((i) => ({
      productId: i.productId?._id || i.productId,
      variantId: i.variantId,
      quantity: i.quantity,
    }));

    try {
      if (token) {
        await api.createOrder(token, {
          shippingAddress: shippingPayload,
          paymentMethod,
          deliverySlot,
          notes,
          couponCode,
          deliveryFee: 150,
          tax: 0,
        });
        const latest = await api.getCart(token);
        setCart(normalizeCartItems(latest.items || []));
      } else {
        const order = await api.createGuestOrder(guestCheckoutToken, {
          shippingAddress: shippingPayload,
          paymentMethod,
          deliverySlot,
          notes,
          couponCode,
          deliveryFee: 150,
          tax: 0,
          items,
        });
        appendGuestOrder(order);
        setCart([]);
        localStorage.removeItem(GUEST_CART_KEY);
      }
      navigate('/');
    } catch (err) {
      setAppError(err.message);
    }
  }

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const deliveryFee = cart.length ? 150 : 0;

  return (
    <div className="layout">
      <Navbar
        authUser={auth?.user}
        search={search}
        onSearchChange={setSearch}
        onLogout={logout}
        wishlistCount={wishlist.length}
        cartCount={cartCount}
        token={token}
      />

      <main className="content">
        {appError ? (
          <div className="app-alert app-alert--error" role="alert">
            <p className="app-alert-text">{appError}</p>
            <button
              type="button"
              className="app-alert-dismiss"
              onClick={() => setAppError('')}
              aria-label="Dismiss error message"
            >
              ×
            </button>
          </div>
        ) : null}
        <Routes>
          <Route
            path="/"
            element={
              <HomePage
                categories={categories}
                selectedCategory={category}
                onSelectCategory={setCategory}
                products={filteredProducts}
                wishlist={wishlist}
                onOpenProduct={(id) => navigate(`/product/${id}`)}
                onAddToCart={addToCart}
                onToggleWishlist={toggleWishlist}
              />
            }
          />

          <Route
            path="/product/:productId"
            element={
              <ProductRoute
                products={products}
                wishlist={wishlist}
                addToCart={addToCart}
                toggleWishlist={toggleWishlist}
                token={token}
                authUser={auth?.user}
                mergeProductIntoList={mergeProductIntoList}
                onNotifyError={setAppError}
              />
            }
          />

          <Route
            path="/checkout"
            element={
              <CheckoutPage
                catalogProducts={products}
                cart={cart}
                subtotal={subtotal}
                deliveryFee={deliveryFee}
                token={token}
                onSetQty={setQty}
                onRemove={removeLine}
                onCheckout={checkout}
                onNotifyError={setAppError}
              />
            }
          />

          <Route
            path="/wishlist"
            element={
              <WishlistPage
                products={products}
                wishlist={wishlist}
                onOpenProduct={(id) => navigate(`/product/${id}`)}
                onAddToCart={addToCart}
                onToggleWishlist={toggleWishlist}
              />
            }
          />

          <Route
            path="/orders"
            element={
              <OrdersPage
                token={token}
                guestOrders={guestOrders}
                onOpenAuth={() => navigate('/login')}
                onNotifyError={setAppError}
              />
            }
          />

          <Route path="/login" element={<LoginPage token={token} onLogin={saveAuth} />} />

          <Route path="/signup" element={<SignupPage token={token} onLogin={saveAuth} />} />

          <Route
            path="/admin/*"
            element={<AdminLayout authUser={auth?.user} />}
          >
            <Route index element={<AdminDashboardPage token={token} />} />
            <Route path="products" element={<AdminProductsPage token={token} />} />
            <Route path="categories" element={<AdminCategoriesPage token={token} />} />
            <Route path="orders" element={<AdminOrdersPage token={token} />} />
            <Route path="users" element={<AdminUsersPage token={token} />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <Footer />

      <ChatAssistant />
    </div>
  );
}

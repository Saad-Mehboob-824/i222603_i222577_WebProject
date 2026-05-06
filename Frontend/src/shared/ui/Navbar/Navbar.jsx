import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import logoProGet from '../../../assets/Logo.png';

function TopBarBadge({ count }) {
  if (count <= 0) return null;
  const label = count > 99 ? '99+' : String(count);
  return (
    <span className="topbar-badge" aria-hidden>
      {label}
    </span>
  );
}

export default function Navbar({
  authUser,
  search,
  onSearchChange,
  onLogout,
  wishlistCount,
  cartCount,
  token,
}) {
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const closeDrawer = () => setDrawerOpen(false);

  const go = (path) => {
    navigate(path);
    closeDrawer();
  };

  return (
    <>
      <header className="topbar topbar--minimal">
        <button
          type="button"
          className="menu-btn menu-btn--mobile"
          onClick={() => setDrawerOpen((v) => !v)}
          aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={drawerOpen}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        <button
          type="button"
          className="topbar-brand"
          onClick={() => {
            navigate('/');
            closeDrawer();
          }}
          aria-label="ProGet, go to home"
        >
          <img
            className="topbar-brand-img"
            src={logoProGet}
            alt=""
            width={160}
            height={40}
            decoding="async"
          />
        </button>

        <div className="topbar-search-wrap">
          <svg className="topbar-search-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden>
            <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M20 20l-4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            className="search topbar-search"
            placeholder="Search products…"
            value={search}
            onChange={(e) => {
              onSearchChange(e.target.value);
              navigate('/');
            }}
            aria-label="Search products"
          />
        </div>

        <nav className="topbar-nav topbar-nav--desktop" aria-label="Quick links">
          {authUser ? (
            <span
              className="topbar-avatar"
              role="img"
              aria-label={`Signed in as ${authUser.name}`}
              title={authUser.name}
            >
              {(authUser.name?.trim()?.[0] ?? '?').toUpperCase()}
            </span>
          ) : null}

          {authUser ? (
            <button
              type="button"
              className="topbar-icon-btn"
              onClick={onLogout}
              aria-label="Sign out"
              title="Sign out"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </button>
          ) : (
            <button
              type="button"
              className="topbar-icon-btn"
              onClick={() => navigate('/login')}
              aria-label="Sign in"
              title="Sign in"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 3h4a2 2 0 0 1 2 2v4" />
                <path d="M10 14a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
                <path d="M21 21a8 8 0 0 0-16 0" />
              </svg>
            </button>
          )}

          {authUser?.role === 'admin' ? (
            <button
              type="button"
              className="topbar-icon-btn"
              onClick={() => navigate('/admin')}
              aria-label="Admin dashboard"
              title="Admin"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 7h7v7H3z" />
                <path d="M14 3h7v7h-7z" />
                <path d="M14 14h7v7h-7z" />
                <path d="M3 14h7v7H3z" />
              </svg>
            </button>
          ) : null}

          <button
            type="button"
            className="topbar-icon-btn"
            onClick={() => navigate('/orders')}
            aria-label={token ? 'My orders' : 'Orders — guest orders on this device'}
            title={token ? 'My orders' : 'Orders'}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
              <path d="M3 6h18" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
          </button>

          <button
            type="button"
            className="topbar-icon-btn"
            onClick={() => navigate('/wishlist')}
            aria-label={`Wishlist${wishlistCount ? `, ${wishlistCount} items` : ''}`}
            title="Wishlist"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z" />
            </svg>
            <TopBarBadge count={wishlistCount} />
          </button>

          <button
            type="button"
            className="topbar-icon-btn"
            onClick={() => navigate('/checkout')}
            aria-label={`Shopping cart${cartCount ? `, ${cartCount} items` : ''}`}
            title="Cart"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="9" cy="20" r="1" />
              <circle cx="17" cy="20" r="1" />
              <path d="M3 4h2l2.4 10.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.6L22 7H7" />
            </svg>
            <TopBarBadge count={cartCount} />
          </button>
        </nav>
      </header>

      {drawerOpen ? (
        <button
          className="drawer-backdrop drawer-backdrop--mobile"
          type="button"
          onClick={closeDrawer}
          aria-label="Close menu"
        />
      ) : null}
      <aside
        className={drawerOpen ? 'drawer drawer--left drawer--mobile open' : 'drawer drawer--left drawer--mobile'}
        aria-hidden={!drawerOpen}
      >
        <div className="drawer-head">
          <strong className="drawer-title">Menu</strong>
          <button type="button" className="menu-close" onClick={closeDrawer} aria-label="Close menu">
            ×
          </button>
        </div>

        {authUser ? (
          <div className="drawer-user-block">
            <span className="drawer-user-avatar" aria-hidden>
              {(authUser.name?.trim()?.[0] ?? '?').toUpperCase()}
            </span>
            <div className="drawer-user-info">
              <span className="drawer-user-name">{authUser.name}</span>
              <span className="drawer-user-muted">Signed in</span>
            </div>
          </div>
        ) : null}

        <p className="drawer-section-label">Shop</p>
        <button type="button" className="drawer-link" onClick={() => go('/')}>
          Home
        </button>
        <button type="button" className="drawer-link" onClick={() => go('/orders')}>
          Orders
        </button>
        <button type="button" className="drawer-link" onClick={() => go('/wishlist')}>
          Wishlist{' '}
          {wishlistCount > 0 ? <span className="drawer-count">{wishlistCount}</span> : null}
        </button>
        <button type="button" className="drawer-link" onClick={() => go('/checkout')}>
          Checkout{' '}
          {cartCount > 0 ? <span className="drawer-count">{cartCount}</span> : null}
        </button>

        {authUser?.role === 'admin' ? (
          <button type="button" className="drawer-link" onClick={() => go('/admin')}>
            Admin dashboard
          </button>
        ) : null}

        <p className="drawer-section-label">Account</p>
        {authUser ? (
          <button
            type="button"
            className="drawer-link drawer-link--danger"
            onClick={() => {
              closeDrawer();
              onLogout();
            }}
          >
            Sign out
          </button>
        ) : (
          <button type="button" className="drawer-auth-btn" onClick={() => go('/login')}>
            Sign in
          </button>
        )}
      </aside>
    </>
  );
}

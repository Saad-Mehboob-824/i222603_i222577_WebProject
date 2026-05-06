import { NavLink, Outlet, Navigate } from 'react-router-dom';

export default function AdminLayout({ authUser }) {
  if (!authUser) return <Navigate to="/login" replace />;
  if (authUser.role !== 'admin') return <Navigate to="/" replace />;

  const navItems = [
    { to: '/admin', label: 'Overview' },
    { to: '/admin/products', label: 'Products' },
    { to: '/admin/categories', label: 'Categories' },
    { to: '/admin/orders', label: 'Orders' },
    { to: '/admin/users', label: 'Users' },
  ];

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-top">
          <p className="admin-eyebrow">Admin panel</p>
          <h2 className="admin-sidebar-title">{authUser.name || 'Administrator'}</h2>
          <p className="admin-sidebar-copy">Manage the marketplace, inventory, orders, and accounts.</p>
        </div>

        <nav className="admin-nav" aria-label="Admin navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/admin'}
              className={({ isActive }) =>
                isActive ? 'admin-nav-link admin-nav-link--active' : 'admin-nav-link'
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="admin-content">
        <Outlet />
      </main>
    </div>
  );
}

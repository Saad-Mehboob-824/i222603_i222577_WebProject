import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../../../shared/api/api';
import { formatPKR } from '../../../../shared/lib/format/format';

const tiles = [
  { key: 'products', label: 'Products', link: '/admin/products', description: 'Manage catalog items' },
  { key: 'categories', label: 'Categories', link: '/admin/categories', description: 'Organize product groups' },
  { key: 'orders', label: 'Orders', link: '/admin/orders', description: 'Track and update orders' },
  { key: 'users', label: 'Users', link: '/admin/users', description: 'Manage customer accounts' },
];

export default function AdminDashboardPage({ token }) {
  const [counts, setCounts] = useState({ products: 0, categories: 0, orders: 0, users: 0 });
  const [sales, setSales] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const [productRes, categoryRes, orderRes, userRes] = await Promise.all([
          api.adminGetProducts(token),
          api.adminGetCategories(token),
          api.adminListOrders(token),
          api.adminListUsers(token),
        ]);
        if (!active) return;
        setCounts({
          products: productRes.total || 0,
          categories: categoryRes.total || 0,
          orders: orderRes.total || 0,
          users: userRes.total || 0,
        });
        setSales(
          Array.isArray(orderRes.data)
            ? orderRes.data.reduce((sum, order) => sum + Number(order.total || 0), 0)
            : 0
        );
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Could not load admin dashboard');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <section className="admin-panel">
      <div className="admin-page-head">
        <div>
          <p className="admin-eyebrow">Overview</p>
          <h1>Marketplace administration</h1>
          <p className="admin-copy">Review catalog data, customer orders, and user activity from one control panel.</p>
        </div>
      </div>

      {error ? <div className="admin-alert">{error}</div> : null}
      {loading ? <div className="admin-loading">Loading admin data…</div> : null}

      <div className="admin-summary-grid">
        <article className="admin-tile admin-tile--accent">
          <p className="admin-tile-label">Total sales</p>
          <strong className="admin-tile-value">{formatPKR(sales)}</strong>
          <p className="admin-tile-note">Orders processed this session.</p>
        </article>
        <article className="admin-tile">
          <p className="admin-tile-label">Products</p>
          <strong className="admin-tile-value">{counts.products}</strong>
          <Link className="admin-tile-link" to="/admin/products">Manage products</Link>
        </article>
        <article className="admin-tile">
          <p className="admin-tile-label">Categories</p>
          <strong className="admin-tile-value">{counts.categories}</strong>
          <Link className="admin-tile-link" to="/admin/categories">Manage categories</Link>
        </article>
        <article className="admin-tile">
          <p className="admin-tile-label">Orders</p>
          <strong className="admin-tile-value">{counts.orders}</strong>
          <Link className="admin-tile-link" to="/admin/orders">View orders</Link>
        </article>
        <article className="admin-tile">
          <p className="admin-tile-label">Users</p>
          <strong className="admin-tile-value">{counts.users}</strong>
          <Link className="admin-tile-link" to="/admin/users">Manage users</Link>
        </article>
      </div>

      <div className="admin-section admin-section--actions">
        <h2>Quick actions</h2>
        <div className="admin-nav-quick">
          {tiles.map((tile) => (
            <Link key={tile.key} className="admin-action-card" to={tile.link}>
              <h3>{tile.label}</h3>
              <p>{tile.description}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

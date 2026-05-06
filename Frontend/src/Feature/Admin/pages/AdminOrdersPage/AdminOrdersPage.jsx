import { useEffect, useState } from 'react';
import { api } from '../../../../shared/api/api';
import { formatPKR } from '../../../../shared/lib/format/format';

const STATUS_OPTIONS = [
  'placed',
  'confirmed',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
];

export default function AdminOrdersPage({ token }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.adminListOrders(token);
        if (!active) return;
        setOrders(res.data || []);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Unable to load orders');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  async function updateStatus(orderId, status) {
    setError('');
    try {
      const updated = await api.adminPatchOrder(token, orderId, { orderStatus: status });
      setOrders((prev) => prev.map((item) => (String(item._id) === String(orderId) ? updated : item)));
    } catch (err) {
      setError(err.message || 'Could not update order status');
    }
  }

  const items = orders.length;
  const totalValue = orders.reduce((sum, order) => sum + Number(order.total || 0), 0);

  return (
    <section className="admin-panel admin-panel--wide">
      <div className="admin-page-head">
        <div>
          <p className="admin-eyebrow">Order management</p>
          <h1>Orders</h1>
          <p className="admin-copy">Review recent orders and move orders through fulfillment stages.</p>
        </div>
        <div className="admin-summary-inline">
          <div className="admin-summary-item">
            <span>Total orders</span>
            <strong>{items}</strong>
          </div>
          <div className="admin-summary-item">
            <span>Order volume</span>
            <strong>{formatPKR(totalValue)}</strong>
          </div>
        </div>
      </div>

      {error ? <div className="admin-alert">{error}</div> : null}
      {loading ? <div className="admin-loading">Loading orders…</div> : null}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Total</th>
              <th>Payment</th>
              <th>Status</th>
              <th>Updated</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => {
              const customer =
                order.userId?.email || order.userId?.name || order.guestEmail || 'Guest';
              return (
                <tr key={order._id}>
                  <td>{order.orderNumber || String(order._id).slice(-8)}</td>
                  <td>{customer}</td>
                  <td>{formatPKR(order.total)}</td>
                  <td>{order.paymentStatus}</td>
                  <td>
                    <select
                      className="admin-input admin-input--small"
                      value={order.orderStatus || 'placed'}
                      onChange={(e) => updateStatus(order._id, e.target.value)}
                    >
                      {STATUS_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>{order.updatedAt ? new Date(order.updatedAt).toLocaleString() : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../../../../shared/api/api';
import { formatPKR } from '../../../../shared/lib/format/format';

const PROGRESS_STEPS = [
  { key: 'received', title: 'Received', caption: 'Order received' },
  { key: 'prep', title: 'Preparing & packing', caption: 'Warehouse is preparing your items' },
  { key: 'enroute', title: 'En route', caption: 'Courier is on the way' },
  { key: 'delivered', title: 'Delivered', caption: 'Handed off successfully' },
];

function getProgressPhases(orderStatus) {
  const s = orderStatus || 'placed';
  if (s === 'cancelled') {
    return PROGRESS_STEPS.map((step) => ({ ...step, phase: 'cancelled' }));
  }
  if (s === 'delivered') {
    return PROGRESS_STEPS.map((step) => ({ ...step, phase: 'done' }));
  }
  let activeIndex = 0;
  if (s === 'placed') activeIndex = 0;
  else if (s === 'confirmed' || s === 'packed') activeIndex = 1;
  else if (s === 'shipped') activeIndex = 2;
  else activeIndex = 0;

  return PROGRESS_STEPS.map((step, i) => {
    if (i < activeIndex) return { ...step, phase: 'done' };
    if (i === activeIndex) return { ...step, phase: 'current' };
    return { ...step, phase: 'upcoming' };
  });
}

function formatMethod(m) {
  const map = {
    COD: 'Cash on delivery',
    card: 'Card',
    easypaisa: 'EasyPaisa',
    jazzcash: 'JazzCash',
  };
  return map[m] || m || '—';
}

function formatStatus(s) {
  if (!s) return '—';
  return String(s).replace(/_/g, ' ');
}

function OrderProgressTrack({ phases, orderCancelled }) {
  return (
    <div className="order-progress-track">
      {orderCancelled ? (
        <p className="order-progress-cancelled-msg" role="status">
          This order was cancelled — no further delivery stages will occur.
        </p>
      ) : null}
      <ol className="order-progress-list">
        {phases.map((step, idx) => {
          let symbol = idx + 1;
          if (step.phase === 'done') symbol = '✓';
          else if (step.phase === 'cancelled') symbol = '—';
          return (
            <li key={step.key} className={`order-progress-row order-progress-row--${step.phase}`}>
              <div className="order-progress-marker-col">
                <span className={`order-progress-dot order-progress-dot--${step.phase}`}>{symbol}</span>
                {idx < phases.length - 1 ? (
                  <span className={`order-progress-connector order-progress-connector--${step.phase}`} aria-hidden />
                ) : null}
              </div>
              <div className="order-progress-body">
                <strong className="order-progress-title">{step.title}</strong>
                <span className="order-progress-caption">{step.caption}</span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function OrderDetailModal({ order, onClose }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  if (!order) return null;

  const phases = getProgressPhases(order.orderStatus);
  const orderCancelled = order.orderStatus === 'cancelled';

  const idStr =
    typeof order._id === 'object' ? order._id?.toString?.() ?? '' : String(order._id || '');
  const dateStr = order.createdAt
    ? new Date(order.createdAt).toLocaleString('en-PK', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : '—';
  const qty = Array.isArray(order.items) ? order.items.reduce((a, x) => a + x.quantity, 0) : 0;

  const modal = (
    <div
      className="order-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="order-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-modal-title"
        tabIndex={-1}
      >
        <div className="order-modal-toolbar">
          <div>
            <p className="order-modal-eyebrow">Order</p>
            <h2 id="order-modal-title" className="order-modal-title-text">
              {order.orderNumber}
            </h2>
            <p className="order-modal-meta">{dateStr} · {qty} item{qty === 1 ? '' : 's'}</p>
          </div>
          <button type="button" className="order-modal-close" onClick={onClose} aria-label="Close order details">
            ×
          </button>
        </div>

        <div className="order-modal-highlight">
          <div className="order-modal-pills">
            <span className={`pill-status ${order.orderStatus}`}>{formatStatus(order.orderStatus)}</span>
            <span className={`pill-pay ${order.paymentStatus}`}>{formatStatus(order.paymentStatus)}</span>
          </div>
          <p className="order-modal-total-label">Total</p>
          <p className="order-modal-total-value">{formatPKR(order.total)}</p>
        </div>

        <section className="order-modal-section">
          <h3 className="order-modal-section-title">Delivery progress</h3>
          <OrderProgressTrack phases={phases} orderCancelled={orderCancelled} />
        </section>

        <div className="order-detail-grid order-modal-detail-grid">
          <div>
            <h3>Shipping</h3>
            <p>
              {[order.shippingAddress?.fullName, order.shippingAddress?.phone].filter(Boolean).join(' · ')}
            </p>
            <p className="muted">
              {[
                [order.shippingAddress?.line1, order.shippingAddress?.line2].filter(Boolean).join(', '),
                order.shippingAddress?.city,
                order.shippingAddress?.province,
                order.shippingAddress?.postalCode,
              ]
                .filter(Boolean)
                .join(', ')}
            </p>
          </div>
          <div>
            <h3>Payment</h3>
            <p>{formatMethod(order.paymentMethod)}</p>
            {order.couponCode ? <p className="muted">Coupon: {order.couponCode}</p> : null}
          </div>
        </div>

        <h3 className="order-items-head">Items</h3>
        <ul className="order-lines">
          {(order.items || []).map((it, idx) => (
            <li key={`${idStr}:${idx}`}>
              <img src={it.image || 'https://picsum.photos/seed/ord/56/56'} alt="" />
              <div className="line-body">
                <strong>{it.name}</strong>
                {(it.size || it.color) && (
                  <span className="muted">
                    {it.size}
                    {it.size && it.color ? ' · ' : ''}
                    {it.color}
                  </span>
                )}
                <span>
                  ×{it.quantity} · {formatPKR(it.price)} each · {formatPKR(it.subtotal)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}

export default function OrdersPage({ token, guestOrders = [], onOpenAuth, onNotifyError }) {
  const [apiOrders, setApiOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);

  const orders = token ? apiOrders : guestOrders;

  useEffect(() => {
    if (!token) {
      /* eslint-disable-next-line react-hooks/set-state-in-effect -- clear server orders when logged out */
      setApiOrders([]);
      setLoading(false);
      setErr('');
      return undefined;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setErr('');
      try {
        const res = await api.listMyOrders(token);
        if (!cancelled) setApiOrders(res.data || []);
      } catch (e) {
        if (!cancelled) {
          setErr(e.message);
          onNotifyError?.(e.message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, onNotifyError]);

  if (!token && !guestOrders?.length) {
    return (
      <section className="orders-page guest">
        <h1 className="orders-title">Your orders</h1>
        <p className="orders-lead">
          Signed-out cart, wishlist, and orders you complete as a guest stay on this device (browser local storage).
        </p>
        <p className="orders-muted" style={{ maxWidth: '420px', marginBottom: '1rem', lineHeight: 1.5 }}>
          Place a guest checkout to see orders here until you clear site data or use another browser. Sign in to sync
          purchases to your account.
        </p>
        <button type="button" className="orders-login-btn" onClick={onOpenAuth}>
          Sign in
        </button>
      </section>
    );
  }

  if (token && loading) {
    return (
      <section className="orders-page orders-page--list">
        <h1 className="orders-title">Your orders</h1>
        <p className="orders-muted">Loading…</p>
      </section>
    );
  }

  if (token && err) {
    return (
      <section className="orders-page orders-page--list">
        <h1 className="orders-title">Your orders</h1>
        <p className="orders-error">{err}</p>
      </section>
    );
  }

  if (!orders.length) {
    return (
      <section className="orders-page empty">
        <h1 className="orders-title">Your orders</h1>
        <p className="orders-lead">You have not placed any orders yet.</p>
      </section>
    );
  }

  return (
    <section className="orders-page orders-page--list">
      <h1 className="orders-title">Your orders</h1>
      {!token ? (
        <p className="orders-muted orders-page-note">
          Stored on this browser only (
          <button
            type="button"
            className="orders-inline-link"
            onClick={onOpenAuth}
          >
            sign in to use your account
          </button>
          ).
        </p>
      ) : null}
      <p className="orders-sub">{orders.length} order{orders.length === 1 ? '' : 's'}</p>
      <ul className="orders-list orders-list--wide">
        {orders.map((o) => {
          const idStr = typeof o._id === 'object' ? o._id?.toString?.() ?? '' : String(o._id || '');
          const dateStr = o.createdAt
            ? new Date(o.createdAt).toLocaleString('en-PK', {
                dateStyle: 'medium',
                timeStyle: 'short',
              })
            : '—';
          const qty = Array.isArray(o.items) ? o.items.reduce((a, x) => a + x.quantity, 0) : 0;
          return (
            <li key={idStr} className="order-card-wrap">
              <button
                type="button"
                className="order-card order-card--row"
                onClick={() => setSelectedOrder(o)}
              >
                <div className="order-card-left">
                  <span className="order-number">{o.orderNumber}</span>
                  <span className="order-meta">{dateStr}</span>
                </div>
                <div className="order-card-mid">
                  <span className="order-pills">
                    <span className={`pill-status ${o.orderStatus}`}>{formatStatus(o.orderStatus)}</span>
                    <span className={`pill-pay ${o.paymentStatus}`}>{formatStatus(o.paymentStatus)}</span>
                  </span>
                  <span className="order-card-items">{qty} item{qty === 1 ? '' : 's'}</span>
                </div>
                <div className="order-card-right">
                  <strong className="order-total">{formatPKR(o.total)}</strong>
                  <span className="order-card-cta">View progress →</span>
                </div>
              </button>
            </li>
          );
        })}
      </ul>

      {selectedOrder ? <OrderDetailModal order={selectedOrder} onClose={() => setSelectedOrder(null)} /> : null}
    </section>
  );
}

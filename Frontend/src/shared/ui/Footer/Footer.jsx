import { useNavigate } from 'react-router-dom';

export default function Footer() {
  const navigate = useNavigate();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <strong className="footer-logo">ProGet</strong>
          <p className="footer-tagline">Fresh groceries, thoughtfully delivered.</p>
        </div>

        <nav className="footer-col" aria-label="Shopping">
          <h2 className="footer-heading">Shop</h2>
          <button type="button" className="footer-link-btn" onClick={() => navigate('/')}>
            Home
          </button>
          <button type="button" className="footer-link-btn" onClick={() => navigate('/checkout')}>
            Checkout
          </button>
          <button type="button" className="footer-link-btn" onClick={() => navigate('/wishlist')}>
            Wishlist
          </button>
          <button type="button" className="footer-link-btn" onClick={() => navigate('/orders')}>
            Orders
          </button>
        </nav>

        <div className="footer-col">
          <h2 className="footer-heading">Help</h2>
          <p className="footer-text">Pakistan-wide delivery · Secure checkout · Easy returns</p>
          <p className="footer-text footer-muted">support@ProGet.pk</p>
        </div>
      </div>

      <div className="footer-bottom">
        <p className="footer-copy">© {year} ProGet. All rights reserved.</p>
      </div>
    </footer>
  );
}

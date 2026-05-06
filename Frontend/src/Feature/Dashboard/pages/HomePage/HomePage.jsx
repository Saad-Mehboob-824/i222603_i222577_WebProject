import CategoryChips from '../../components/CategoryChips/CategoryChips';
import ProductCard from '../../components/ProductCard/ProductCard';

export default function HomePage({
  categories,
  selectedCategory,
  onSelectCategory,
  products,
  wishlist,
  onOpenProduct,
  onAddToCart,
  onToggleWishlist,
}) {
  return (
    <>
      <section className="hero">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-content">
          <span className="hero-badge">⚡ 30 Min Delivery</span>
          <h1>Fresh groceries delivered fast</h1>
          <p>Get your daily essentials, fresh produce, and household items delivered right to your door.</p>
          <div className="hero-cta-row">
            <button className="hero-cta">Shop Now</button>
            <div className="hero-pill">Free delivery over PKR 3,000</div>
          </div>
        </div>
        <div className="hero-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="140" height="140" fill="none" stroke="currentColor" strokeWidth="1.2">
            <path d="M6 7h15l-1.4 6.6a2 2 0 0 1-2 1.6H9.1a2 2 0 0 1-2-1.5L5.3 5H3" />
            <circle cx="10" cy="19" r="1.5" />
            <circle cx="17" cy="19" r="1.5" />
            <path d="M12 5a2.7 2.7 0 1 0-5.4 0c0 1.5 1.4 3.2 2.7 4.5C10.6 8.2 12 6.5 12 5Z" />
          </svg>
        </div>
      </section>
      <CategoryChips
        categories={categories}
        selectedCategory={selectedCategory}
        onSelect={onSelectCategory}
      />
      <section className="grid">
        {products.map((p) => (
          <ProductCard
            key={p._id}
            product={p}
            inWishlist={wishlist.includes(p._id)}
            onOpen={() => onOpenProduct(p._id)}
            onAddToCart={() => onAddToCart(p)}
            onToggleWishlist={() => onToggleWishlist(p._id)}
          />
        ))}
      </section>
    </>
  );
}

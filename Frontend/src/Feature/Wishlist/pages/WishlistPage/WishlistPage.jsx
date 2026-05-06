import ProductCard from '../../../Dashboard/components/ProductCard/ProductCard';

export default function WishlistPage({ products, wishlist, onOpenProduct, onAddToCart, onToggleWishlist }) {
  const items = products.filter((p) => wishlist.includes(p._id));
  return (
    <section>
      <h2>My wishlist</h2>
      {items.length === 0 ? (
        <p>No items in wishlist.</p>
      ) : (
        <div className="grid">
          {items.map((p) => (
            <ProductCard
              key={p._id}
              product={p}
              inWishlist
              onOpen={() => onOpenProduct(p._id)}
              onAddToCart={() => onAddToCart(p)}
              onToggleWishlist={() => onToggleWishlist(p._id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

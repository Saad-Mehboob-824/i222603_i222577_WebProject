import StarsDisplay from '../../../../shared/ui/Stars/StarsDisplay';
import { formatPKR } from '../../../../shared/lib/format/format';

export default function ProductCard({ product, inWishlist, onOpen, onAddToCart, onToggleWishlist }) {
  return (
    <article className="card">
      <img src={product.images?.[0] || 'https://picsum.photos/seed/gb-default/400/400'} alt={product.name} />
      <h3 onClick={onOpen}>{product.name}</h3>
      <p>{product.unit || '-'}</p>
      <div className="row">
        <strong>{formatPKR(product.basePrice)}</strong>
        <small className="product-card-stars-wrap">
          <StarsDisplay rating={product.averageRating} className="stars-display-card" />
        </small>
      </div>
      <div className="row">
        <button onClick={onAddToCart}>Add to cart</button>
        <button onClick={onToggleWishlist}>{inWishlist ? '♥' : '♡'}</button>
      </div>
    </article>
  );
}

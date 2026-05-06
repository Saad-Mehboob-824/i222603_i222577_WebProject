import { useEffect, useMemo, useState } from 'react';
import ProductCard from '../../components/ProductCard/ProductCard';
import StarsDisplay from '../../../../shared/ui/Stars/StarsDisplay';
import StarPicker from '../../../../shared/ui/Stars/StarPicker';
import { formatPKR } from '../../../../shared/lib/format/format';
import { api } from '../../../../shared/api/api';

function SpecRow({ label, value }) {
  return (
    <div className="spec-row">
      <span>{label}</span>
      <strong>{value || '-'}</strong>
    </div>
  );
}

function reviewAuthorName(doc) {
  if (doc?.userId?.name) return doc.userId.name;
  return 'Customer';
}

export default function ProductPage({
  product,
  allProducts,
  wishlist,
  onBack,
  onAddToCart,
  onToggleWishlist,
  onOpenProduct,
  token,
  authUser,
  onSignInRequired,
  onProductUpdated,
  onNotifyError,
}) {
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState(product?.variants?.[0]?.variantId || '');
  const [quantity, setQuantity] = useState(1);

  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [draftRating, setDraftRating] = useState(0);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [formError, setFormError] = useState('');

  const selectedVariant = useMemo(
    () => product?.variants?.find((v) => v.variantId === selectedVariantId) || product?.variants?.[0] || null,
    [product, selectedVariantId]
  );

  const relatedProducts = useMemo(
    () =>
      allProducts
        .filter((p) => p._id !== product._id && p.categoryId === product.categoryId)
        .slice(0, 4),
    [allProducts, product]
  );

  useEffect(() => {
    if (!product?._id) return;
    let cancelled = false;
    (async () => {
      setReviewsLoading(true);
      try {
        const data = await api.getReviewsForProduct(product._id);
        if (!cancelled) setReviews(Array.isArray(data) ? data : []);
      } catch (e) {
        if (!cancelled) onNotifyError?.(e.message);
      } finally {
        if (!cancelled) setReviewsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [product?._id, onNotifyError]);

  useEffect(() => {
    setSelectedImage(0);
    setDraftRating(0);
    setDraftTitle('');
    setDraftBody('');
    setFormError('');
    setSelectedVariantId(product?.variants?.[0]?.variantId || '');
  }, [product?._id]);

  if (!product) return null;

  const images = product.images?.length ? product.images : ['https://picsum.photos/seed/gb-product/800/800'];
  const currentPrice = selectedVariant?.price ?? product.basePrice;
  const inWishlist = wishlist.includes(product._id);

  const myUserId = authUser ? (authUser._id ?? authUser.id) : null;
  const alreadyReviewed =
    myUserId && reviews.some((r) => String(r.userId?._id ?? r.userId) === String(myUserId));

  async function handleSubmitReview(e) {
    e.preventDefault();
    setFormError('');
    if (!token) {
      onSignInRequired?.();
      return;
    }
    if (draftRating < 1) {
      setFormError('Please choose a star rating (1–5).');
      return;
    }
    setSubmitting(true);
    try {
      await api.createReview(token, {
        productId: product._id,
        rating: draftRating,
        title: draftTitle.trim() || 'Review',
        body: draftBody.trim(),
      });
      const [list, freshProduct] = await Promise.all([
        api.getReviewsForProduct(product._id),
        api.getProduct(product._id),
      ]);
      setReviews(Array.isArray(list) ? list : []);
      onProductUpdated?.(freshProduct);
      setDraftRating(0);
      setDraftTitle('');
      setDraftBody('');
    } catch (err) {
      const msg = err.message || 'Could not submit review';
      setFormError(msg);
      onNotifyError?.(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="product-detail-wrap">
      <button className="link-btn back-btn" onClick={onBack}>
        ← Back to products
      </button>

      <div className="product-box detailed">
        <div>
          <img src={images[selectedImage]} alt={product.name} className="main-image" />
          <div className="thumbs">
            {images.map((img, idx) => (
              <button
                key={`${img}-${idx}`}
                className={idx === selectedImage ? 'thumb active' : 'thumb'}
                onClick={() => setSelectedImage(idx)}
              >
                <img src={img} alt={`${product.name}-${idx + 1}`} />
              </button>
            ))}
          </div>
        </div>

        <div className="product-meta">
          <div className="pill-row">
            {product.badge && <span className="pill badge">{product.badge}</span>}
            <span className="pill">{product.brand || 'Brand'}</span>
            <span className="pill">{product.stock > 0 ? 'In Stock' : 'Out of Stock'}</span>
          </div>

          <h2>{product.name}</h2>
          <p className="subtitle">{product.description || 'No description available.'}</p>

          <div className="rating-line rating-line-with-stars">
            <StarsDisplay rating={product.averageRating} className="stars-display-lg" />
            <span className="rating-summary">
              <span className="rating-avg-num">{Number(product.averageRating || 0).toFixed(1)}</span>{' '}
              <span className="rating-count">({product.reviewCount || 0} reviews)</span>
            </span>
            <span>{product.soldCount || 0} sold</span>
          </div>

          <div className="price-block">
            <strong>{formatPKR(currentPrice)}</strong>
            {product.comparePrice ? <span>{formatPKR(product.comparePrice)}</span> : null}
            {product.discount ? <em>{product.discount}% OFF</em> : null}
          </div>

          <div className="variant-section">
            <h4>Choose variant</h4>
            <div className="variants">
              {(product.variants || []).map((v) => (
                <button
                  key={v.variantId}
                  className={selectedVariantId === v.variantId ? 'variant active' : 'variant'}
                  onClick={() => setSelectedVariantId(v.variantId)}
                >
                  <span>{v.size || v.variantId}</span>
                  <small>{formatPKR(v.price)}</small>
                </button>
              ))}
            </div>
          </div>

          <div className="qty-add">
            <div className="qty-box">
              <button onClick={() => setQuantity((q) => Math.max(1, q - 1))}>-</button>
              <span>{quantity}</span>
              <button onClick={() => setQuantity((q) => q + 1)}>+</button>
            </div>
            <button
              className="primary"
              onClick={() => onAddToCart(product, selectedVariant, quantity)}
              disabled={!selectedVariant || selectedVariant.stock <= 0}
            >
              Add to cart
            </button>
            <button onClick={() => onToggleWishlist(product._id)}>
              {inWishlist ? 'Remove wishlist' : 'Save wishlist'}
            </button>
          </div>

          <div className="highlights">
            <h4>Highlights</h4>
            <ul>
              <li>Fast delivery in selected slots</li>
              <li>Secure payment options and COD</li>
              <li>Easy return/refund support</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-card">
          <h3>Product details</h3>
          <SpecRow label="Unit" value={product.unit} />
          <SpecRow label="Category ID" value={product.categoryId} />
          <SpecRow label="Brand" value={product.brand} />
          <SpecRow label="Tags" value={(product.tags || []).join(', ')} />
          <SpecRow label="Total Stock" value={String(product.stock || 0)} />
        </div>

        <div className="detail-card detail-card-reviews">
          <h3>Reviews</h3>

          {!token ? (
            <div className="review-signin-banner">
              <p className="review-signin-text">Sign in to rate this product and write a review.</p>
              <button type="button" className="review-signin-btn" onClick={() => onSignInRequired?.()}>
                Sign in to review
              </button>
            </div>
          ) : (
            <div className="review-compose">
              <h4 className="review-compose-title">{alreadyReviewed ? 'Your review' : 'Write a review'}</h4>
              {alreadyReviewed ? (
                <p className="review-once-msg">You have already submitted a review for this product.</p>
              ) : (
                <form className="review-form" onSubmit={handleSubmitReview}>
                  <label className="review-form-label">
                    Rating
                    <StarPicker value={draftRating} onChange={setDraftRating} disabled={submitting} />
                  </label>
                  <label className="review-form-label">
                    Title <span className="review-optional">(optional)</span>
                    <input
                      className="review-form-input"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      placeholder="Summarize your experience"
                      maxLength={120}
                      disabled={submitting}
                    />
                  </label>
                  <label className="review-form-label">
                    Review
                    <textarea
                      className="review-form-textarea"
                      value={draftBody}
                      onChange={(e) => setDraftBody(e.target.value)}
                      placeholder="What did you like or dislike?"
                      rows={4}
                      maxLength={2000}
                      disabled={submitting}
                    />
                  </label>
                  {formError ? (
                    <p className="review-form-error" role="alert">
                      {formError}
                    </p>
                  ) : null}
                  <button type="submit" className="review-submit-btn" disabled={submitting}>
                    {submitting ? 'Submitting…' : 'Post review'}
                  </button>
                </form>
              )}
            </div>
          )}

          <div className="reviews-list-head">
            {reviewsLoading ? (
              <p className="reviews-muted">Loading reviews…</p>
            ) : reviews.length === 0 ? (
              <p className="reviews-muted">No reviews yet. Be the first to share your thoughts!</p>
            ) : (
              <ul className="reviews-list">
                {reviews.map((r) => (
                  <li key={r._id} className="review-item">
                    <div className="review-item-top">
                      <StarsDisplay rating={r.rating} className="stars-display-md" />
                      <strong className="review-item-title">{r.title || 'Review'}</strong>
                    </div>
                    <p className="review-item-body">{r.body || ''}</p>
                    <div className="review-item-meta">
                      <small>{reviewAuthorName(r)}</small>
                      {r.isVerified ? <span className="review-verified">Verified purchase</span> : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {!!relatedProducts.length && (
        <section>
          <h3 className="section-title">Related products</h3>
          <div className="grid">
            {relatedProducts.map((p) => (
              <ProductCard
                key={p._id}
                product={p}
                inWishlist={wishlist.includes(p._id)}
                onOpen={() => onOpenProduct(p._id)}
                onAddToCart={() => onAddToCart(p)}
                onToggleWishlist={() => onToggleWishlist(p._id)}
              />
            ))}
          </div>
        </section>
      )}
    </section>
  );
}

/** Visual row of 5 stars using ★ / ☆ (HTML text, gold filled). */
export default function StarsDisplay({ rating, className = '' }) {
  const value = Math.round(Math.min(5, Math.max(0, Number(rating) || 0)));
  const filled = '★'.repeat(value);
  const empty = '☆'.repeat(5 - value);
  return (
    <span className={`stars-display ${className}`.trim()} title={`${value} out of 5`}>
      <span className="visually-hidden">{`${value} out of 5 stars`}</span>
      <span className="stars-display-glyphs" aria-hidden>
        <span className="stars-display-filled">{filled}</span>
        <span className="stars-display-empty">{empty}</span>
      </span>
    </span>
  );
}

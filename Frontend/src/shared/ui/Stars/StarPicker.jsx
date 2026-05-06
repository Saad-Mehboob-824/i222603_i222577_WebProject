import { useState } from 'react';

/**
 * Classic 1–5 star control: hover highlights, click sets value. Filled stars use .star-picker-on (gold).
 */
export default function StarPicker({ value, onChange, disabled, name = 'rating' }) {
  const [hover, setHover] = useState(null);
  const shown = hover ?? value ?? 0;

  return (
    <div className="star-picker" role="group" aria-label="Your rating">
      <input type="hidden" name={name} value={value || 0} readOnly aria-hidden />
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className={`star-picker-star ${n <= shown ? 'star-picker-on' : ''}`}
          disabled={disabled}
          onMouseEnter={() => !disabled && setHover(n)}
          onMouseLeave={() => setHover(null)}
          onClick={() => !disabled && onChange(n)}
          aria-label={`${n} star${n === 1 ? '' : 's'}`}
          aria-pressed={value === n ? 'true' : value > n ? 'true' : 'false'}
        >
          ★
        </button>
      ))}
    </div>
  );
}

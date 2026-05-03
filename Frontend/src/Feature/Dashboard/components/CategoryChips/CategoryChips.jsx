export default function CategoryChips({ categories, selectedCategory, onSelect }) {
  return (
    <section className="chips">
      <button className={selectedCategory === 'all' ? 'active' : ''} onClick={() => onSelect('all')}>
        All
      </button>
      {categories.map((c) => (
        <button
          key={c._id}
          className={selectedCategory === c._id ? 'active' : ''}
          onClick={() => onSelect(c._id)}
        >
          {c.name}
        </button>
      ))}
    </section>
  );
}

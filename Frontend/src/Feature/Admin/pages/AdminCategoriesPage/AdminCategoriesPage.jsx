import { useEffect, useState } from 'react';
import { api } from '../../../../shared/api/api';

const defaultForm = {
  name: '',
  slug: '',
  parentId: '',
  image: '',
  icon: '',
  sortOrder: '0',
  isActive: true,
};

export default function AdminCategoriesPage({ token }) {
  const [categories, setCategories] = useState([]);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.adminGetCategories(token);
        if (!active) return;
        setCategories(res.data || []);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Unable to load categories');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  function resetForm() {
    setSelected(null);
    setForm(defaultForm);
    setError('');
  }

  function setField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function editCategory(category) {
    setSelected(category);
    setForm({
      name: category.name || '',
      slug: category.slug || '',
      parentId: category.parentId || '',
      image: category.image || '',
      icon: category.icon || '',
      sortOrder: String(category.sortOrder || 0),
      isActive: category.isActive !== false,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function saveCategory(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (!form.name.trim() || !form.slug.trim()) {
        throw new Error('Name and slug are required.');
      }
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        parentId: form.parentId || undefined,
        image: form.image.trim() || undefined,
        icon: form.icon.trim() || undefined,
        sortOrder: Number(form.sortOrder) || 0,
        isActive: form.isActive,
      };
      const doc = selected
        ? await api.adminUpdateCategory(token, selected._id, payload)
        : await api.adminCreateCategory(token, payload);
      setCategories((prev) => {
        if (selected) {
          return prev.map((item) => (String(item._id) === String(doc._id) ? doc : item));
        }
        return [doc, ...prev];
      });
      resetForm();
    } catch (err) {
      setError(err.message || 'Could not save category');
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteCategory(categoryId) {
    if (!window.confirm('Delete this category? This cannot be undone.')) return;
    try {
      await api.adminDeleteCategory(token, categoryId);
      setCategories((prev) => prev.filter((item) => String(item._id) !== String(categoryId)));
      if (selected && String(selected._id) === String(categoryId)) resetForm();
    } catch (err) {
      setError(err.message || 'Could not delete category');
    }
  }

  return (
    <section className="admin-panel admin-panel--wide">
      <div className="admin-page-head">
        <div>
          <p className="admin-eyebrow">Catalog groups</p>
          <h1>Categories</h1>
          <p className="admin-copy">Add categories and manage the category hierarchy for your storefront.</p>
        </div>
        <button type="button" className="admin-btn admin-btn--secondary" onClick={resetForm}>
          New category
        </button>
      </div>

      {error ? <div className="admin-alert">{error}</div> : null}
      {loading ? <div className="admin-loading">Loading categories…</div> : null}

      <form className="admin-form" onSubmit={saveCategory}>
        <div className="admin-form-grid">
          <label className="admin-field">
            <span>Name</span>
            <input
              value={form.name}
              onChange={(e) => setField('name', e.target.value)}
              className="admin-input"
              required
            />
          </label>
          <label className="admin-field">
            <span>Slug</span>
            <input
              value={form.slug}
              onChange={(e) => setField('slug', e.target.value)}
              className="admin-input"
              required
            />
          </label>
          <label className="admin-field">
            <span>Parent category</span>
            <select
              className="admin-input"
              value={form.parentId}
              onChange={(e) => setField('parentId', e.target.value)}
            >
              <option value="">None</option>
              {categories
                .filter((cat) => !selected || String(cat._id) !== String(selected._id))
                .map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
            </select>
          </label>
          <label className="admin-field">
            <span>Image URL</span>
            <input
              value={form.image}
              onChange={(e) => setField('image', e.target.value)}
              className="admin-input"
            />
          </label>
          <label className="admin-field">
            <span>Icon</span>
            <input
              value={form.icon}
              onChange={(e) => setField('icon', e.target.value)}
              className="admin-input"
            />
          </label>
          <label className="admin-field">
            <span>Sort order</span>
            <input
              type="number"
              min="0"
              value={form.sortOrder}
              onChange={(e) => setField('sortOrder', e.target.value)}
              className="admin-input"
            />
          </label>
          <label className="admin-field admin-field--checkbox">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setField('isActive', e.target.checked)}
            />
            <span>Active category</span>
          </label>
        </div>

        <div className="admin-form-actions">
          <button className="admin-btn" type="submit" disabled={submitting}>
            {selected ? 'Save category' : 'Create category'}
          </button>
          {selected ? (
            <button className="admin-btn admin-btn--secondary" type="button" onClick={resetForm}>
              Cancel edit
            </button>
          ) : null}
        </div>
      </form>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Slug</th>
              <th>Parent</th>
              <th>Active</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((category) => (
              <tr key={category._id}>
                <td>{category.name}</td>
                <td>{category.slug}</td>
                <td>
                  {categories.find((cat) => String(cat._id) === String(category.parentId))?.name || '—'}
                </td>
                <td>{category.isActive ? 'Active' : 'Inactive'}</td>
                <td className="admin-actions-cell">
                  <button type="button" className="admin-btn admin-btn--small" onClick={() => editCategory(category)}>
                    Edit
                  </button>
                  <button type="button" className="admin-btn admin-btn--small admin-btn--danger" onClick={() => deleteCategory(category._id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

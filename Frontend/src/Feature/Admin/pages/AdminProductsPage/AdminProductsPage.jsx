import { useEffect, useMemo, useState } from 'react';
import { api } from '../../../../shared/api/api';
import { formatPKR } from '../../../../shared/lib/format/format';

const defaultForm = {
  name: '',
  slug: '',
  categoryId: '',
  brand: '',
  description: '',
  unit: '',
  basePrice: '',
  comparePrice: '',
  stock: '0',
  badge: '',
  imageUrl: '',
  tags: '',
  isActive: true,
};

function productPayload(form) {
  return {
    name: form.name.trim(),
    slug: form.slug.trim(),
    categoryId: form.categoryId || undefined,
    brand: form.brand.trim(),
    description: form.description.trim(),
    unit: form.unit.trim(),
    basePrice: Number(form.basePrice) || 0,
    comparePrice: Number(form.comparePrice) || 0,
    stock: Number(form.stock) || 0,
    badge: form.badge || undefined,
    isActive: form.isActive,
    images: form.imageUrl ? [form.imageUrl.trim()] : [],
    tags: form.tags
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean),
  };
}

export default function AdminProductsPage({ token }) {
  const [products, setProducts] = useState([]);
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
        const [productRes, categoryRes] = await Promise.all([
          api.adminGetProducts(token),
          api.getCategories(),
        ]);
        if (!active) return;
        setProducts(productRes.data || []);
        setCategories(Array.isArray(categoryRes) ? categoryRes : []);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Failed to load products');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  const categoryById = useMemo(
    () => new Map(categories.map((cat) => [String(cat._id), cat.name])),
    [categories]
  );

  function resetForm() {
    setSelected(null);
    setForm(defaultForm);
    setError('');
  }

  function setField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function editProduct(product) {
    setSelected(product);
    setForm({
      name: product.name || '',
      slug: product.slug || '',
      categoryId: String(product.categoryId || ''),
      brand: product.brand || '',
      description: product.description || '',
      unit: product.unit || '',
      basePrice: String(product.basePrice || ''),
      comparePrice: String(product.comparePrice || ''),
      stock: String(product.stock || 0),
      badge: product.badge || '',
      imageUrl: product.images?.[0] || '',
      tags: Array.isArray(product.tags) ? product.tags.join(', ') : '',
      isActive: product.isActive !== false,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function saveProduct(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = productPayload(form);
      if (!payload.name || !payload.slug || !payload.categoryId) {
        throw new Error('Name, slug, and category are required.');
      }
      const doc = selected
        ? await api.adminUpdateProduct(token, selected._id, payload)
        : await api.adminCreateProduct(token, payload);
      setProducts((prev) => {
        if (selected) {
          return prev.map((item) => (String(item._id) === String(doc._id) ? doc : item));
        }
        return [doc, ...prev];
      });
      resetForm();
    } catch (err) {
      setError(err.message || 'Could not save product');
    } finally {
      setSubmitting(false);
    }
  }

  async function removeProduct(productId) {
    if (!window.confirm('Delete this product permanently?')) return;
    try {
      await api.adminDeleteProduct(token, productId);
      setProducts((prev) => prev.filter((item) => String(item._id) !== String(productId)));
      if (selected && String(selected._id) === String(productId)) resetForm();
    } catch (err) {
      setError(err.message || 'Could not delete product');
    }
  }

  return (
    <section className="admin-panel admin-panel--wide">
      <div className="admin-page-head">
        <div>
          <p className="admin-eyebrow">Product catalog</p>
          <h1>Products</h1>
          <p className="admin-copy">
            Create and update products for your catalog. Active products appear in the public storefront.
          </p>
        </div>
        <button type="button" className="admin-btn admin-btn--secondary" onClick={resetForm}>
          New product
        </button>
      </div>

      {error ? <div className="admin-alert">{error}</div> : null}
      {loading ? <div className="admin-loading">Loading products…</div> : null}

      <form className="admin-form" onSubmit={saveProduct}>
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
            <span>Category</span>
            <select
              value={form.categoryId}
              onChange={(e) => setField('categoryId', e.target.value)}
              className="admin-input"
              required
            >
              <option value="">Select category</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </label>
          <label className="admin-field">
            <span>Brand</span>
            <input
              value={form.brand}
              onChange={(e) => setField('brand', e.target.value)}
              className="admin-input"
            />
          </label>
          <label className="admin-field">
            <span>Unit</span>
            <input
              value={form.unit}
              onChange={(e) => setField('unit', e.target.value)}
              className="admin-input"
            />
          </label>
          <label className="admin-field">
            <span>Base price</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.basePrice}
              onChange={(e) => setField('basePrice', e.target.value)}
              className="admin-input"
              required
            />
          </label>
          <label className="admin-field">
            <span>Compare price</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.comparePrice}
              onChange={(e) => setField('comparePrice', e.target.value)}
              className="admin-input"
            />
          </label>
          <label className="admin-field">
            <span>Stock</span>
            <input
              type="number"
              min="0"
              value={form.stock}
              onChange={(e) => setField('stock', e.target.value)}
              className="admin-input"
              required
            />
          </label>
          <label className="admin-field">
            <span>Badge</span>
            <input
              value={form.badge}
              onChange={(e) => setField('badge', e.target.value)}
              className="admin-input"
              placeholder="New, Sale, Popular"
            />
          </label>
          <label className="admin-field admin-field--full">
            <span>Description</span>
            <textarea
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              className="admin-input admin-textarea"
            />
          </label>
          <label className="admin-field admin-field--full">
            <span>Image URL</span>
            <input
              value={form.imageUrl}
              onChange={(e) => setField('imageUrl', e.target.value)}
              className="admin-input"
            />
          </label>
          <label className="admin-field admin-field--full">
            <span>Tags</span>
            <input
              value={form.tags}
              onChange={(e) => setField('tags', e.target.value)}
              className="admin-input"
              placeholder="comma-separated"
            />
          </label>
          <label className="admin-field admin-field--checkbox">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setField('isActive', e.target.checked)}
            />
            <span>Active product</span>
          </label>
        </div>

        <div className="admin-form-actions">
          <button className="admin-btn" type="submit" disabled={submitting}>
            {selected ? 'Save changes' : 'Create product'}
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
              <th>Price</th>
              <th>Stock</th>
              <th>Category</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product._id}>
                <td>{product.name}</td>
                <td>{formatPKR(product.basePrice)}</td>
                <td>{product.stock}</td>
                <td>{categoryById.get(String(product.categoryId)) || '—'}</td>
                <td>{product.isActive ? 'Active' : 'Inactive'}</td>
                <td className="admin-actions-cell">
                  <button type="button" className="admin-btn admin-btn--small" onClick={() => editProduct(product)}>
                    Edit
                  </button>
                  <button type="button" className="admin-btn admin-btn--small admin-btn--danger" onClick={() => removeProduct(product._id)}>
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

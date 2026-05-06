import { useState } from 'react';
import { api } from '../../../../shared/api/api';

const emptyForm = {
  label: 'Home',
  fullName: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  province: '',
  postalCode: '',
  isDefault: false,
};

export default function AddAddressModal({ open, onClose, token, onSaved, onError }) {
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  }

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const body = {
        label: form.label,
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        line1: form.line1.trim(),
        line2: (form.line2 || '').trim(),
        city: form.city.trim(),
        province: form.province.trim(),
        postalCode: (form.postalCode || '').trim(),
        country: 'PK',
        isDefault: form.isDefault,
      };
      const doc = await api.createAddress(token, body);
      setForm(emptyForm);
      onSaved(doc);
      onClose();
    } catch (err) {
      onError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <h3>Add delivery address</h3>
        <p className="modal-sub">Saved to your account for future orders.</p>
        <form onSubmit={submit} className="form">
          <label className="field-label">Label</label>
          <select name="label" value={form.label} onChange={handleChange} required>
            <option value="Home">Home</option>
            <option value="Work">Work</option>
            <option value="Other">Other</option>
          </select>
          <input
            name="fullName"
            placeholder="Full name"
            value={form.fullName}
            onChange={handleChange}
            required
          />
          <input
            name="phone"
            placeholder="Phone"
            value={form.phone}
            onChange={handleChange}
            required
          />
          <input
            name="line1"
            placeholder="Street address"
            value={form.line1}
            onChange={handleChange}
            required
          />
          <input
            name="line2"
            placeholder="Apartment, suite (optional)"
            value={form.line2}
            onChange={handleChange}
          />
          <div className="form-row-2">
            <div>
              <input name="city" placeholder="City" value={form.city} onChange={handleChange} required />
            </div>
            <div>
              <input name="province" placeholder="Province" value={form.province} onChange={handleChange} required />
            </div>
          </div>
          <input
            name="postalCode"
            placeholder="Postal code (optional)"
            value={form.postalCode}
            onChange={handleChange}
          />
          <label className="checkbox-row">
            <input name="isDefault" type="checkbox" checked={form.isDefault} onChange={handleChange} />
            Set as default address
          </label>
          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" disabled={loading}>
              {loading ? 'Saving…' : 'Save address'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

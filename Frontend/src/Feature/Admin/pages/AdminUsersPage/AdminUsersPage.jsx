import { useEffect, useState } from 'react';
import { api } from '../../../../shared/api/api';

const ROLE_OPTIONS = ['customer', 'admin'];

export default function AdminUsersPage({ token }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.adminListUsers(token);
        if (!active) return;
        setUsers(res.data || []);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Unable to load users');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  async function updateUser(userId, patch) {
    setError('');
    try {
      const updated = await api.adminPatchUser(token, userId, patch);
      setUsers((prev) => prev.map((item) => (String(item._id) === String(userId) ? updated : item)));
    } catch (err) {
      setError(err.message || 'Unable to update user');
    }
  }

  return (
    <section className="admin-panel admin-panel--wide">
      <div className="admin-page-head">
        <div>
          <p className="admin-eyebrow">User accounts</p>
          <h1>Users</h1>
          <p className="admin-copy">Manage customers and administrators across the storefront.</p>
        </div>
      </div>

      {error ? <div className="admin-alert">{error}</div> : null}
      {loading ? <div className="admin-loading">Loading users…</div> : null}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Verified</th>
              <th>Points</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user._id}>
                <td>{user.name || '—'}</td>
                <td>{user.email}</td>
                <td>
                  <select
                    className="admin-input admin-input--small"
                    value={user.role || 'customer'}
                    onChange={(e) => updateUser(user._id, { role: e.target.value })}
                  >
                    {ROLE_OPTIONS.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </td>
                <td>{user.isVerified ? 'Yes' : 'No'}</td>
                <td>{user.loyaltyPoints || 0}</td>
                <td className="admin-actions-cell">
                  <button
                    type="button"
                    className="admin-btn admin-btn--small"
                    onClick={() => updateUser(user._id, { isVerified: !user.isVerified })}
                  >
                    {user.isVerified ? 'Unverify' : 'Verify'}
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

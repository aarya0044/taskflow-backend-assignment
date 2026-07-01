import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export default function AdminPanel() {
  const { user, logout } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    api.get('/admin/users')
      .then(({ data }) => setUsers(data.data))
      .catch(() => showToast('Failed to load users', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const toggleStatus = async (id) => {
    try {
      const { data } = await api.patch(`/admin/users/${id}/toggle`);
      setUsers(us => us.map(u => u.id === id ? data.data : u));
      showToast(`User ${data.data.isActive ? 'activated' : 'deactivated'}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to toggle status', 'error');
    }
  };

  return (
    <>
      <nav className="navbar">
        <span className="navbar-brand">⚡ TaskFlow</span>
        <div className="navbar-right">
          <Link to="/dashboard" className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
            ← Dashboard
          </Link>
          <div className="user-badge">
            <span>{user?.name}</span>
            <span className="role-badge admin">ADMIN</span>
          </div>
          <button className="btn btn-secondary" style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }} onClick={logout}>
            Sign Out
          </button>
        </div>
      </nav>

      <div className="page">
        <div className="page-header">
          <div>
            <h2>🛡️ Admin Panel</h2>
            <p style={{ color: 'var(--muted)', fontSize: '0.875rem', marginTop: 4 }}>
              Manage all users
            </p>
          </div>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
            <div className="spinner" />
          </div>
        ) : (
          <div style={{ background: 'var(--surface)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Tasks</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 500 }}>{u.name}</td>
                      <td style={{ color: 'var(--muted)' }}>{u.email}</td>
                      <td><span className={`role-badge ${u.role.toLowerCase()}`}>{u.role}</span></td>
                      <td style={{ color: 'var(--muted)' }}>{u._count?.tasks ?? 0}</td>
                      <td>
                        <span style={{
                          color: u.isActive ? 'var(--success)' : 'var(--danger)',
                          fontWeight: 600, fontSize: '0.8rem',
                        }}>
                          {u.isActive ? '● Active' : '○ Inactive'}
                        </span>
                      </td>
                      <td style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td>
                        {u.id !== user?.id && (
                          <button
                            className={`btn ${u.isActive ? 'btn-danger' : 'btn-success'}`}
                            style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }}
                            onClick={() => toggleStatus(u.id)}
                          >
                            {u.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {toast && (
        <div style={{
          position: 'fixed', bottom: '1.5rem', right: '1.5rem',
          background: toast.type === 'error' ? '#450a0a' : '#022c22',
          border: `1px solid ${toast.type === 'error' ? '#7f1d1d' : '#064e3b'}`,
          color: toast.type === 'error' ? '#fca5a5' : '#6ee7b7',
          padding: '0.75rem 1.25rem', borderRadius: '10px', fontWeight: 500,
          boxShadow: 'var(--shadow)', zIndex: 999, fontSize: '0.875rem',
        }}>
          {toast.msg}
        </div>
      )}
    </>
  );
}

import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

const STATUSES = ['TODO', 'IN_PROGRESS', 'DONE'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];

const statusLabel = { TODO: 'To Do', IN_PROGRESS: 'In Progress', DONE: 'Done' };

function TaskModal({ task, onClose, onSave }) {
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    status: task?.status || 'TODO',
    priority: task?.priority || 'MEDIUM',
    dueDate: task?.dueDate ? task.dueDate.slice(0, 16) : '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { setError('Title is required'); return; }
    setLoading(true); setError('');
    try {
      const payload = {
        ...form,
        dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null,
      };
      if (task) {
        const { data } = await api.patch(`/tasks/${task.id}`, payload);
        onSave(data.data, false);
      } else {
        const { data } = await api.post('/tasks', payload);
        onSave(data.data, true);
      }
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save task');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <h3>{task ? '✏️ Edit Task' : '➕ New Task'}</h3>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Title *</label>
            <input name="title" value={form.title} onChange={handleChange} placeholder="Task title" />
          </div>
          <div className="form-group">
            <label>Description</label>
            <input name="description" value={form.description} onChange={handleChange} placeholder="Optional details" />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Status</label>
              <select name="status" value={form.status} onChange={handleChange}>
                {STATUSES.map(s => <option key={s} value={s}>{statusLabel[s]}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Priority</label>
              <select name="priority" value={form.priority} onChange={handleChange}>
                {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label>Due Date</label>
            <input type="datetime-local" name="dueDate" value={form.dueDate} onChange={handleChange} />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving…' : 'Save Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1, page: 1 });
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'create' | taskObj
  const [filters, setFilters] = useState({ search: '', status: '', priority: '', page: 1 });
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: filters.page, limit: 9 });
      if (filters.search) params.set('search', filters.search);
      if (filters.status) params.set('status', filters.status);
      if (filters.priority) params.set('priority', filters.priority);
      const { data } = await api.get(`/tasks?${params}`);
      setTasks(data.data);
      setMeta(data.meta);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to fetch tasks', 'error');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const handleSave = (task, isNew) => {
    if (isNew) { fetchTasks(); showToast('Task created!'); }
    else {
      setTasks(ts => ts.map(t => t.id === task.id ? task : t));
      showToast('Task updated!');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${id}`);
      setTasks(ts => ts.filter(t => t.id !== id));
      showToast('Task deleted');
    } catch (err) {
      showToast(err.response?.data?.message || 'Delete failed', 'error');
    }
  };

  const handleFilterChange = (e) =>
    setFilters(f => ({ ...f, [e.target.name]: e.target.value, page: 1 }));

  return (
    <>
      <nav className="navbar">
        <span className="navbar-brand">⚡ TaskFlow</span>
        <div className="navbar-right">
          {user?.role === 'ADMIN' && (
            <Link to="/admin" className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>Admin Panel</Link>
          )}
          <div className="user-badge">
            <span>{user?.name}</span>
            <span className={`role-badge ${user?.role?.toLowerCase()}`}>{user?.role}</span>
          </div>
          <button className="btn btn-secondary" style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }} onClick={logout}>
            Sign Out
          </button>
        </div>
      </nav>

      <div className="page">
        <div className="page-header">
          <div>
            <h2>My Tasks</h2>
            <p style={{ color: 'var(--muted)', fontSize: '0.875rem', marginTop: '4px' }}>
              {meta.total} task{meta.total !== 1 ? 's' : ''} total
            </p>
          </div>
          <button className="btn btn-primary" onClick={() => setModal('create')}>
            + New Task
          </button>
        </div>

        {/* Filters */}
        <div className="filters">
          <input
            placeholder="🔍 Search tasks…"
            name="search" value={filters.search}
            onChange={handleFilterChange}
          />
          <select name="status" value={filters.status} onChange={handleFilterChange}>
            <option value="">All statuses</option>
            {STATUSES.map(s => <option key={s} value={s}>{statusLabel[s]}</option>)}
          </select>
          <select name="priority" value={filters.priority} onChange={handleFilterChange}>
            <option value="">All priorities</option>
            {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>

        {/* Tasks grid */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
            <div className="spinner" />
          </div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <p>No tasks found. Create your first one!</p>
          </div>
        ) : (
          <div className="tasks-grid">
            {tasks.map(task => (
              <div key={task.id} className="task-card">
                <div className="task-card-header">
                  <span className="task-title">{task.title}</span>
                  <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                </div>
                {task.description && <p className="task-desc">{task.description}</p>}
                <div className="task-meta">
                  <span className={`badge badge-${task.status}`}>{statusLabel[task.status]}</span>
                  {task.dueDate && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
                      Due: {new Date(task.dueDate).toLocaleDateString()}
                    </span>
                  )}
                  {user?.role === 'ADMIN' && task.user && (
                    <span style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>
                      @{task.user.name}
                    </span>
                  )}
                </div>
                <div className="task-actions">
                  <button className="btn btn-secondary" onClick={() => setModal(task)}>Edit</button>
                  <button className="btn btn-danger" onClick={() => handleDelete(task.id)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {meta.totalPages > 1 && (
          <div className="pagination">
            <button
              className="btn btn-secondary"
              disabled={filters.page <= 1}
              onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))}
            >← Prev</button>
            <span style={{ color: 'var(--muted)', fontSize: '0.875rem', padding: '0 0.5rem' }}>
              {filters.page} / {meta.totalPages}
            </span>
            <button
              className="btn btn-secondary"
              disabled={filters.page >= meta.totalPages}
              onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))}
            >Next →</button>
          </div>
        )}
      </div>

      {/* Toast notification */}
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

      {/* Task modal */}
      {modal && (
        <TaskModal
          task={modal === 'create' ? null : modal}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
    </>
  );
}

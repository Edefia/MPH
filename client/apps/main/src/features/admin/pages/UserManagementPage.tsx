import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import {
  Search, Plus, Edit2, Trash2, Shield, ShieldOff, X, Users, UserCheck, UserX, RefreshCcw,
} from 'lucide-react';
import '../AdminPages.css';

interface User {
  id: string;
  _id?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: string;
  isActive: boolean;
  isEmailVerified: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

const ROLES = [
  { value: 'admin', label: 'Admin' },
  { value: 'staff_kitchen', label: 'Kitchen Staff' },
  { value: 'staff_reception', label: 'Reception Staff' },
  { value: 'staff_security', label: 'Security Staff' },
  { value: 'tenant', label: 'Tenant' },
];

const ROLE_LABELS: Record<string, string> = {
  admin: 'Admin',
  staff_kitchen: 'Kitchen',
  staff_reception: 'Reception',
  staff_security: 'Security',
  tenant: 'Tenant',
};

const emptyForm = {
  firstName: '', lastName: '', email: '', phone: '', password: '', role: 'tenant',
};

export default function UserManagementPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<'create' | 'edit' | 'delete' | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');

  // ─── Queries ────────────────────────────────────────────
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['admin-users', page, search, roleFilter, statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '15');
      if (search) params.set('search', search);
      if (roleFilter) params.set('role', roleFilter);
      if (statusFilter) params.set('isActive', statusFilter);
      const res = await api.get(`/admin/users?${params}`);
      return res.data;
    },
    placeholderData: (prev: any) => prev,
  });

  const users: User[] = data?.data?.users || [];
  const meta = data?.meta || { page: 1, totalPages: 1, total: 0 };

  // ─── Stats ──────────────────────────────────────────────
  const totalUsers = meta.total || users.length;
  const activeCount = users.filter(u => u.isActive).length;
  const staffCount = users.filter(u => u.role.startsWith('staff_')).length;

  // ─── Mutations ──────────────────────────────────────────
  const createUser = useMutation({
    mutationFn: async (data: typeof emptyForm) => {
      const res = await api.post('/admin/users', data);
      return res.data;
    },
    onSuccess: () => {
      toast.success('User created successfully');
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      closeModal();
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.message || 'Failed to create user');
    },
  });

  const updateUser = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await api.put(`/admin/users/${id}`, data);
      return res.data;
    },
    onSuccess: () => {
      toast.success('User updated successfully');
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      closeModal();
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.message || 'Failed to update user');
    },
  });

  const toggleActive = useMutation({
    mutationFn: async (id: string) => {
      await api.put(`/admin/users/${id}/toggle-active`);
    },
    onSuccess: () => {
      toast.success('User status updated');
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });

  const deleteUser = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/admin/users/${id}`);
    },
    onSuccess: () => {
      toast.success('User deleted permanently');
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      closeModal();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to delete user');
      closeModal();
    },
  });

  // ─── Helpers ────────────────────────────────────────────
  const closeModal = () => {
    setModal(null);
    setSelectedUser(null);
    setForm(emptyForm);
    setFormError('');
  };

  const openCreate = () => {
    setForm(emptyForm);
    setFormError('');
    setModal('create');
  };

  const openEdit = (user: User) => {
    setSelectedUser(user);
    setForm({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      password: '',
      role: user.role,
    });
    setFormError('');
    setModal('edit');
  };

  const openDelete = (user: User) => {
    setSelectedUser(user);
    setModal('delete');
  };

  const handleSubmit = () => {
    setFormError('');
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setFormError('First and last name are required'); return;
    }
    if (!form.email.trim()) { setFormError('Email is required'); return; }
    if (!form.phone.trim()) { setFormError('Phone number is required'); return; }

    if (modal === 'create') {
      if (!form.password || form.password.length < 8) {
        setFormError('Password must be at least 8 characters'); return;
      }
      createUser.mutate(form);
    } else if (modal === 'edit' && selectedUser) {
      const payload: any = {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone,
        role: form.role,
      };
      updateUser.mutate({ id: selectedUser.id || selectedUser._id!, data: payload });
    }
  };

  const getUserId = (u: User) => u.id || u._id!;

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">User Management</h1>
          <p className="admin-page-subtitle">Manage all system users, roles, and permissions</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {isFetching && <RefreshCcw size={16} className="animate-spin" style={{ color: 'var(--gold)' }} />}
          <button className="admin-btn admin-btn--primary" onClick={openCreate}>
            <Plus size={16} /> Add User
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="admin-stats">
        <div className="admin-stat">
          <span className="admin-stat-value">{totalUsers}</span>
          <span className="admin-stat-label">Total Users</span>
        </div>
        <div className="admin-stat">
          <span className="admin-stat-value">{activeCount}</span>
          <span className="admin-stat-label">Active</span>
        </div>
        <div className="admin-stat">
          <span className="admin-stat-value">{staffCount}</span>
          <span className="admin-stat-label">Staff</span>
        </div>
        <div className="admin-stat">
          <span className="admin-stat-value">{ROLES.length}</span>
          <span className="admin-stat-label">Roles</span>
        </div>
      </div>

      {/* Filters */}
      <div className="admin-filters">
        <div className="admin-search-wrap">
          <Search size={16} className="admin-search-icon" />
          <input
            className="admin-search"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select
          className="admin-filter-select"
          value={roleFilter}
          onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
        >
          <option value="">All Roles</option>
          {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
        <select
          className="admin-filter-select"
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
        >
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>

      {/* Table */}
      <div className="admin-card">
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Phone</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last Login</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '40px' }}>Loading users...</td></tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="admin-empty">
                      <div className="admin-empty-icon"><Users size={24} /></div>
                      <span>No users found</span>
                    </div>
                  </td>
                </tr>
              ) : users.map(user => (
                <tr key={getUserId(user)}>
                  <td>
                    <div className="admin-user-cell">
                      <div className="admin-user-avatar">
                        {user.firstName.charAt(0)}{user.lastName.charAt(0)}
                      </div>
                      <div className="admin-user-info">
                        <span className="admin-user-name">{user.firstName} {user.lastName}</span>
                        <span className="admin-user-email">{user.email}</span>
                      </div>
                    </div>
                  </td>
                  <td>{user.phone}</td>
                  <td>
                    <span className={`admin-tag admin-tag--${user.role}`}>
                      {ROLE_LABELS[user.role] || user.role}
                    </span>
                  </td>
                  <td>
                    <span className={`admin-tag ${user.isActive ? 'admin-tag--active' : 'admin-tag--inactive'}`}>
                      {user.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)' }}>
                    {user.lastLoginAt
                      ? new Date(user.lastLoginAt).toLocaleDateString()
                      : '—'}
                  </td>
                  <td style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)' }}>
                    {new Date(user.createdAt).toLocaleDateString()}
                  </td>
                  <td>
                    <div className="admin-actions">
                      <button
                        className="admin-action-btn"
                        title="Edit user"
                        onClick={() => openEdit(user)}
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        className="admin-action-btn"
                        title={user.isActive ? 'Deactivate' : 'Activate'}
                        onClick={() => toggleActive.mutate(getUserId(user))}
                      >
                        {user.isActive ? <ShieldOff size={14} /> : <Shield size={14} />}
                      </button>
                      <button
                        className="admin-action-btn admin-action-btn--danger"
                        title="Delete user"
                        onClick={() => openDelete(user)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {meta.totalPages > 1 && (
          <div className="admin-pagination">
            <span>Page {meta.page} of {meta.totalPages} ({meta.total} users)</span>
            <div className="admin-pagination-btns">
              <button
                className="admin-pagination-btn"
                disabled={page <= 1}
                onClick={() => setPage(p => p - 1)}
              >Previous</button>
              <button
                className="admin-pagination-btn"
                disabled={page >= meta.totalPages}
                onClick={() => setPage(p => p + 1)}
              >Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {(modal === 'create' || modal === 'edit') && (
        <div className="admin-modal-overlay" onClick={closeModal}>
          <div className="admin-modal" onClick={e => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h2 className="admin-modal-title">
                {modal === 'create' ? 'Create New User' : `Edit — ${selectedUser?.firstName} ${selectedUser?.lastName}`}
              </h2>
              <button className="admin-action-btn" onClick={closeModal}><X size={16} /></button>
            </div>
            <div className="admin-modal-body">
              {formError && (
                <div style={{
                  background: 'rgba(239,68,68,0.1)', color: '#ef4444',
                  padding: '10px 14px', borderRadius: 'var(--radius-md)',
                  fontSize: '0.82rem', marginBottom: '16px',
                }}>{formError}</div>
              )}
              <div className="admin-form-row">
                <div className="admin-form-group">
                  <label className="admin-form-label">First Name</label>
                  <input
                    className="admin-form-input"
                    value={form.firstName}
                    onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))}
                    placeholder="John"
                  />
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Last Name</label>
                  <input
                    className="admin-form-input"
                    value={form.lastName}
                    onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))}
                    placeholder="Doe"
                  />
                </div>
              </div>
              <div className="admin-form-group">
                <label className="admin-form-label">Email</label>
                <input
                  className="admin-form-input"
                  type="email"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  placeholder="john@example.com"
                />
              </div>
              <div className="admin-form-row">
                <div className="admin-form-group">
                  <label className="admin-form-label">Phone</label>
                  <input
                    className="admin-form-input"
                    value={form.phone}
                    onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                    placeholder="024XXXXXXX"
                  />
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Role</label>
                  <select
                    className="admin-form-select"
                    value={form.role}
                    onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                  >
                    {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                </div>
              </div>
              {modal === 'create' && (
                <div className="admin-form-group">
                  <label className="admin-form-label">Password</label>
                  <input
                    className="admin-form-input"
                    type="password"
                    value={form.password}
                    onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                    placeholder="Minimum 8 characters"
                  />
                </div>
              )}
            </div>
            <div className="admin-modal-footer">
              <button className="admin-btn admin-btn--ghost" onClick={closeModal}>Cancel</button>
              <button
                className="admin-btn admin-btn--primary"
                onClick={handleSubmit}
                disabled={createUser.isPending || updateUser.isPending}
              >
                {(createUser.isPending || updateUser.isPending) ? 'Saving...' : modal === 'create' ? 'Create User' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {modal === 'delete' && selectedUser && (
        <div className="admin-modal-overlay" onClick={closeModal}>
          <div className="admin-modal" style={{ maxWidth: '420px' }} onClick={e => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h2 className="admin-modal-title">Delete User</h2>
              <button className="admin-action-btn" onClick={closeModal}><X size={16} /></button>
            </div>
            <div className="admin-modal-body">
              <p className="admin-confirm-text">
                Are you sure you want to permanently delete{' '}
                <span className="admin-confirm-highlight">{selectedUser.firstName} {selectedUser.lastName}</span>?
                This action cannot be undone. All data associated with this user will be removed.
              </p>
            </div>
            <div className="admin-modal-footer">
              <button className="admin-btn admin-btn--ghost" onClick={closeModal}>Cancel</button>
              <button
                className="admin-btn admin-btn--danger"
                onClick={() => deleteUser.mutate(getUserId(selectedUser))}
                disabled={deleteUser.isPending}
              >
                {deleteUser.isPending ? 'Deleting...' : 'Delete User'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

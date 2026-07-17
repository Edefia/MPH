import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';
import { Tag, Plus, Edit2, Trash2, Search, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';
import '../RestaurantPages.css';

const fetchPromotions = async (params: any) => {
  const query = new URLSearchParams(params).toString();
  const res = await api.get(`/restaurant/admin/promotions?${query}`);
  return res.data.data;
};

export default function PromotionsManagementPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<any>(null);

  const { data: promotionsData, isLoading } = useQuery({
    queryKey: ['admin-promotions', page, search, status],
    queryFn: () => fetchPromotions({
      page,
      limit: 20,
      ...(search ? { search } : {}),
      ...(status !== 'all' ? { status } : {})
    }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/restaurant/admin/promotions/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-promotions'] });
      toast.success('Promotion deleted');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to delete promotion')
  });

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this promotion?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleEdit = (promo: any) => {
    setEditingPromo(promo);
    setIsModalOpen(true);
  };

  const handleAddNew = () => {
    setEditingPromo(null);
    setIsModalOpen(true);
  };

  return (
    <div className="rp-page">
      <div className="rp-page-header">
        <div>
          <h1 className="rp-page-title">Promotions & Discounts</h1>
          <p className="rp-page-subtitle">Create and manage promo codes, discounts, and special offers.</p>
        </div>
        <div className="rp-header-actions">
          <button className="rp-btn rp-btn--primary" onClick={handleAddNew}>
            <Plus size={16} /> New Promotion
          </button>
        </div>
      </div>

      <div className="rp-card">
        <div className="rp-toolbar">
          <div className="rp-search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search promo codes..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <div className="rp-toolbar-right">
            <select
              className="rp-select"
              value={status}
              onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="expired">Expired</option>
            </select>
          </div>
        </div>

        <div className="rp-table-wrap">
          <table className="rp-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Description</th>
                <th>Discount</th>
                <th>Usage</th>
                <th>Validity</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="rp-text-center rp-py-8">Loading promotions...</td>
                </tr>
              ) : !promotionsData?.promotions?.length ? (
                <tr>
                  <td colSpan={7} className="rp-text-center rp-py-8">
                    No promotions found. Create one to get started.
                  </td>
                </tr>
              ) : (
                promotionsData.promotions.map((promo: any) => {
                  const isExpired = new Date() > new Date(promo.validUntil);
                  return (
                    <tr key={promo.id}>
                      <td>
                        <span className="rp-promo-code">
                          <Tag size={14} className="rp-icon-gold" /> {promo.code}
                        </span>
                      </td>
                      <td>
                        <div style={{ color: 'var(--text-primary)' }}>{promo.description}</div>
                        {promo.conditions?.minOrderValue && (
                          <div className="rp-item-meta" style={{ marginTop: 4 }}>
                            Min spend: GHS {promo.conditions.minOrderValue}
                          </div>
                        )}
                      </td>
                      <td className="rp-text-gold rp-text-bold">
                        {promo.discountType === 'percentage'
                          ? `${promo.discountValue}% OFF`
                          : `GHS ${promo.discountValue} OFF`}
                      </td>
                      <td>
                        {promo.currentUses} / {promo.maxUses === null ? '∞' : promo.maxUses}
                      </td>
                      <td>
                        <div style={{ color: 'var(--text-primary)' }}>
                          {format(new Date(promo.validFrom), 'MMM d, yyyy')}
                        </div>
                        <div className="rp-item-meta">
                          to {format(new Date(promo.validUntil), 'MMM d, yyyy')}
                        </div>
                      </td>
                      <td>
                        {!promo.isActive ? (
                          <span className="rp-tag rp-tag--cancelled">Inactive</span>
                        ) : isExpired ? (
                          <span className="rp-tag rp-tag--neutral">Expired</span>
                        ) : (
                          <span className="rp-tag rp-tag--confirmed">Active</span>
                        )}
                      </td>
                      <td>
                        <div className="rp-action-group">
                          <button
                            className="rp-icon-btn"
                            onClick={() => handleEdit(promo)}
                            title="Edit"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            className="rp-icon-btn rp-icon-btn--danger"
                            onClick={() => handleDelete(promo.id)}
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {promotionsData && promotionsData.pagination.totalPages > 1 && (
          <div className="rp-pagination">
            <button
              className="rp-btn rp-btn--outline rp-btn--sm"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft size={14} /> Previous
            </button>
            <span className="rp-pagination-info">
              Page {page} of {promotionsData.pagination.totalPages}
            </span>
            <button
              className="rp-btn rp-btn--outline rp-btn--sm"
              disabled={page === promotionsData.pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>

      {isModalOpen && (
        <PromotionModal
          promo={editingPromo}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => {
            setIsModalOpen(false);
            queryClient.invalidateQueries({ queryKey: ['admin-promotions'] });
          }}
        />
      )}
    </div>
  );
}

function PromotionModal({
  promo,
  onClose,
  onSuccess,
}: {
  promo: any;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [formData, setFormData] = useState({
    code: promo?.code || '',
    description: promo?.description || '',
    discountType: promo?.discountType || 'percentage',
    discountValue: promo?.discountValue || '',
    maxUses: promo?.maxUses === null ? '' : promo?.maxUses || '',
    validFrom: promo?.validFrom
      ? new Date(promo.validFrom).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0],
    validUntil: promo?.validUntil
      ? new Date(promo.validUntil).toISOString().split('T')[0]
      : '',
    isActive: promo ? promo.isActive : true,
    minOrderValue: promo?.conditions?.minOrderValue || ''
  });

  const mutation = useMutation({
    mutationFn: (data: any) =>
      promo
        ? api.put(`/restaurant/admin/promotions/${promo.id}`, data)
        : api.post('/restaurant/admin/promotions', data),
    onSuccess: () => {
      toast.success(`Promotion ${promo ? 'updated' : 'created'}`);
      onSuccess();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to save promotion')
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...formData,
      code: formData.code.toUpperCase(),
      discountValue: Number(formData.discountValue),
      maxUses: formData.maxUses === '' ? null : Number(formData.maxUses),
      conditions: {
        ...(formData.minOrderValue ? { minOrderValue: Number(formData.minOrderValue) } : {})
      }
    };
    mutation.mutate(payload);
  };

  return (
    <div className="rp-modal-overlay" onClick={onClose}>
      <div className="rp-modal" onClick={(e) => e.stopPropagation()}>
        <div className="rp-modal-header">
          <h2 className="rp-modal-title">{promo ? 'Edit Promotion' : 'Create Promotion'}</h2>
          <button className="rp-icon-btn" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </div>

        <form id="promo-form" onSubmit={handleSubmit} className="rp-modal-body">
          <div className="rp-form-row">
            <div className="rp-form-group">
              <label className="rp-label">Promo Code *</label>
              <input
                required
                type="text"
                className="rp-input"
                value={formData.code}
                onChange={(e) => setFormData((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                placeholder="e.g. SUMMER20"
              />
            </div>
            <div className="rp-form-group">
              <label className="rp-label">Status</label>
              <select
                className="rp-input"
                value={formData.isActive.toString()}
                onChange={(e) => setFormData((f) => ({ ...f, isActive: e.target.value === 'true' }))}
              >
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
          </div>

          <div className="rp-form-group">
            <label className="rp-label">Description *</label>
            <input
              required
              type="text"
              className="rp-input"
              value={formData.description}
              onChange={(e) => setFormData((f) => ({ ...f, description: e.target.value }))}
              placeholder="e.g. 20% off for summer"
            />
          </div>

          <div className="rp-form-row">
            <div className="rp-form-group">
              <label className="rp-label">Discount Type *</label>
              <select
                required
                className="rp-input"
                value={formData.discountType}
                onChange={(e) => setFormData((f) => ({ ...f, discountType: e.target.value }))}
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (GHS)</option>
              </select>
            </div>
            <div className="rp-form-group">
              <label className="rp-label">Discount Value *</label>
              <input
                required
                type="number"
                step="any"
                min="0"
                className="rp-input"
                value={formData.discountValue}
                onChange={(e) => setFormData((f) => ({ ...f, discountValue: e.target.value }))}
                placeholder={formData.discountType === 'percentage' ? 'e.g. 20' : 'e.g. 50'}
              />
            </div>
          </div>

          <div className="rp-form-row">
            <div className="rp-form-group">
              <label className="rp-label">Valid From *</label>
              <input
                required
                type="date"
                className="rp-input"
                value={formData.validFrom}
                onChange={(e) => setFormData((f) => ({ ...f, validFrom: e.target.value }))}
              />
            </div>
            <div className="rp-form-group">
              <label className="rp-label">Valid Until *</label>
              <input
                required
                type="date"
                className="rp-input"
                value={formData.validUntil}
                onChange={(e) => setFormData((f) => ({ ...f, validUntil: e.target.value }))}
              />
            </div>
          </div>

          <div className="rp-dynamic-section">
            <div className="rp-form-row">
              <div className="rp-form-group">
                <label className="rp-label">Max Uses <span className="rp-hint">(Optional)</span></label>
                <input
                  type="number"
                  min="1"
                  className="rp-input"
                  value={formData.maxUses}
                  onChange={(e) => setFormData((f) => ({ ...f, maxUses: e.target.value }))}
                  placeholder="Leave empty for unlimited"
                />
              </div>
              <div className="rp-form-group">
                <label className="rp-label">Min Order Value (GHS) <span className="rp-hint">(Optional)</span></label>
                <input
                  type="number"
                  min="0"
                  className="rp-input"
                  value={formData.minOrderValue}
                  onChange={(e) => setFormData((f) => ({ ...f, minOrderValue: e.target.value }))}
                  placeholder="e.g. 100"
                />
              </div>
            </div>
          </div>
        </form>

        <div className="rp-modal-footer">
          <button type="button" className="rp-btn rp-btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="promo-form"
            className="rp-btn rp-btn--primary"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? 'Saving...' : 'Save Promotion'}
          </button>
        </div>
      </div>
    </div>
  );
}

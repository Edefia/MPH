import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';
import {
  Star, ShieldCheck, Flag, CheckCircle, XCircle, Search,
  MessageSquare, Trash2, ChevronLeft, ChevronRight
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import '../RestaurantPages.css';

const fetchAdminReviews = async (params: any) => {
  const query = new URLSearchParams(params).toString();
  const res = await api.get(`/restaurant/admin/reviews?${query}`);
  return res.data.data;
};

const fetchReviewsAnalytics = async () => {
  const res = await api.get('/restaurant/admin/reviews/analytics');
  return res.data.data;
};

const STATUS_TAG: Record<string, string> = {
  approved: 'rp-tag--confirmed',
  featured: 'rp-tag--warning',
  rejected: 'rp-tag--cancelled',
  pending: 'rp-tag--pending',
};

export default function ReviewsManagementPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'pending' | 'approved' | 'featured' | 'rejected'>('pending');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const { data: analytics } = useQuery({
    queryKey: ['reviews-analytics'],
    queryFn: fetchReviewsAnalytics,
  });

  const { data: reviewsData, isLoading: reviewsLoading } = useQuery({
    queryKey: ['admin-reviews', activeTab, page, search],
    queryFn: () => fetchAdminReviews({
      status: activeTab,
      page,
      limit: 20,
      ...(search ? { search } : {})
    }),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/restaurant/admin/reviews/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['reviews-analytics'] });
      toast.success('Review status updated');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  });

  const addReplyMutation = useMutation({
    mutationFn: ({ id, text }: { id: string; text: string }) =>
      api.post(`/restaurant/admin/reviews/${id}/reply`, { text, replierName: 'Zine Kitchen' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
      toast.success('Reply added successfully');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to add reply');
    }
  });

  const deleteReviewMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/restaurant/admin/reviews/${id}`, { data: { confirm: true } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['reviews-analytics'] });
      toast.success('Review permanently deleted');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to delete review');
    }
  });

  const tabs = [
    { key: 'pending' as const, label: 'Pending' },
    { key: 'approved' as const, label: 'Approved' },
    { key: 'featured' as const, label: 'Featured' },
    { key: 'rejected' as const, label: 'Rejected' },
  ];

  return (
    <div className="rp-page">
      <div className="rp-page-header">
        <div>
          <h1 className="rp-page-title">Reviews Management</h1>
          <p className="rp-page-subtitle">Monitor customer feedback, moderate reviews, and respond to guests.</p>
        </div>
      </div>

      {analytics && (
        <div className="rp-stats-grid">
          <div className="rp-stat-card">
            <div className="rp-stat-icon rp-accent--gold">
              <Star size={20} />
            </div>
            <div className="rp-stat-info">
              <span className="rp-stat-label">Average Rating</span>
              <span className="rp-stat-value">{analytics.averageRating}</span>
            </div>
          </div>
          <div className="rp-stat-card">
            <div className="rp-stat-icon rp-accent--blue">
              <MessageSquare size={20} />
            </div>
            <div className="rp-stat-info">
              <span className="rp-stat-label">Total Reviews</span>
              <span className="rp-stat-value">{analytics.totalReviews}</span>
            </div>
          </div>
          <div className="rp-stat-card">
            <div className="rp-stat-icon rp-accent--orange">
              <CheckCircle size={20} />
            </div>
            <div className="rp-stat-info">
              <span className="rp-stat-label">Needs Review</span>
              <span className="rp-stat-value">{analytics.pendingCount}</span>
            </div>
          </div>
          <div className="rp-stat-card">
            <div className="rp-stat-icon rp-accent--orange">
              <Flag size={20} />
            </div>
            <div className="rp-stat-info">
              <span className="rp-stat-label">Flagged (AI)</span>
              <span className="rp-stat-value">{analytics.flaggedCount}</span>
            </div>
          </div>
        </div>
      )}

      <div className="rp-tabs">
        {tabs.map((t) => (
          <button
            key={t.key}
            className={`rp-tab ${activeTab === t.key ? 'rp-tab--active' : ''}`}
            onClick={() => { setActiveTab(t.key); setPage(1); }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="rp-card">
        <div className="rp-toolbar">
          <div className="rp-search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search reviews..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
        </div>

        <div className="rp-card-body">
          {reviewsLoading ? (
            <div className="rp-empty-sm">Loading reviews...</div>
          ) : !reviewsData?.reviews?.length ? (
            <div className="rp-empty-small">No reviews found for this tab.</div>
          ) : (
            <div className="rp-review-list">
              {reviewsData.reviews.map((review: any) => (
                <ReviewAdminCard
                  key={review.id}
                  review={review}
                  onUpdateStatus={(status) => updateStatusMutation.mutate({ id: review.id, status })}
                  onReply={(text) => addReplyMutation.mutate({ id: review.id, text })}
                  onDelete={() => {
                    if (window.confirm('Are you sure you want to permanently delete this review? This action cannot be undone.')) {
                      deleteReviewMutation.mutate(review.id);
                    }
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {reviewsData && reviewsData.pagination.totalPages > 1 && (
          <div className="rp-pagination">
            <button
              className="rp-btn rp-btn--outline rp-btn--sm"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft size={14} /> Previous
            </button>
            <span className="rp-pagination-info">
              Page {page} of {reviewsData.pagination.totalPages}
            </span>
            <button
              className="rp-btn rp-btn--outline rp-btn--sm"
              disabled={page === reviewsData.pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function ReviewAdminCard({
  review,
  onUpdateStatus,
  onReply,
  onDelete,
}: {
  review: any;
  onUpdateStatus: (s: string) => void;
  onReply: (t: string) => void;
  onDelete: () => void;
}) {
  const [replyText, setReplyText] = useState('');
  const [showReplyInput, setShowReplyInput] = useState(false);

  return (
    <div className="rp-review-card">
      <div className="rp-review-top">
        <div className="rp-item-cell">
          {review.menuItemImage && (
            <div className="rp-item-thumb">
              <img src={review.menuItemImage} alt="" />
            </div>
          )}
          <div className="rp-item-info">
            <div className="rp-item-name" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {review.isAnonymous ? 'Anonymous' : review.customerName}
              {review.isVerifiedPurchase && <ShieldCheck size={14} className="rp-text-green" />}
            </div>
            <div className="rp-item-meta">
              Order #{review.orderNumber} · {review.menuItemName} ·{' '}
              {formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })}
            </div>
            <div className="rp-review-stars">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  size={14}
                  className={i < review.rating ? 'rp-icon-gold' : ''}
                  fill={i < review.rating ? 'var(--gold)' : 'none'}
                  color={i < review.rating ? 'var(--gold)' : 'var(--border)'}
                />
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {review.aiSentiment === 'Flagged' && (
            <span className="rp-tag rp-tag--cancelled">
              <Flag size={10} style={{ marginRight: 4 }} /> Auto-Flagged
            </span>
          )}
          <span className={`rp-tag ${STATUS_TAG[review.status] || 'rp-tag--pending'}`}>
            {review.status}
          </span>
        </div>
      </div>

      <p className="rp-review-text">"{review.reviewText}"</p>

      {review.photoUrl && (
        <img src={review.photoUrl} alt="Review" className="rp-review-photo" />
      )}

      {review.adminReply ? (
        <div className="rp-review-reply">
          <div className="rp-review-reply-label">Reply from {review.adminReply.replierName}</div>
          <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
            {review.adminReply.text}
          </div>
        </div>
      ) : showReplyInput ? (
        <div className="rp-dynamic-row" style={{ marginTop: 'var(--space-3)' }}>
          <input
            type="text"
            className="rp-input"
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Type your public response..."
          />
          <button
            className="rp-btn rp-btn--primary rp-btn--sm"
            onClick={() => { onReply(replyText); setShowReplyInput(false); setReplyText(''); }}
          >
            Send Reply
          </button>
          <button className="rp-btn rp-btn--ghost rp-btn--sm" onClick={() => setShowReplyInput(false)}>
            Cancel
          </button>
        </div>
      ) : null}

      <div className="rp-review-actions">
        <div className="rp-action-group">
          {review.status !== 'approved' && review.status !== 'featured' && (
            <button className="rp-btn rp-btn--outline rp-btn--sm" onClick={() => onUpdateStatus('approved')}>
              <CheckCircle size={14} /> Approve
            </button>
          )}
          {review.status !== 'rejected' && (
            <button className="rp-btn rp-btn--outline rp-btn--sm" onClick={() => onUpdateStatus('rejected')}>
              <XCircle size={14} /> Reject
            </button>
          )}
          {review.status !== 'featured' && (
            <button className="rp-btn rp-btn--outline rp-btn--sm" onClick={() => onUpdateStatus('featured')}>
              <Star size={14} /> Feature
            </button>
          )}
          {review.status === 'featured' && (
            <button className="rp-btn rp-btn--ghost rp-btn--sm" onClick={() => onUpdateStatus('approved')}>
              Un-feature
            </button>
          )}
        </div>
        <div className="rp-action-group">
          {!review.adminReply && !showReplyInput && (
            <button className="rp-btn rp-btn--outline rp-btn--sm" onClick={() => setShowReplyInput(true)}>
              <MessageSquare size={14} /> Reply
            </button>
          )}
          <button className="rp-icon-btn rp-icon-btn--danger" onClick={onDelete} title="Delete">
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

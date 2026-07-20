import React, { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';
import {
  Star, ShieldCheck, Flag, CheckCircle, XCircle, Search,
  MessageSquare, Trash2, ChevronLeft, ChevronRight, ChevronDown, ChevronUp,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import '../RestaurantPages.css';

const fetchAdminReviews = async (params: Record<string, string | number | boolean>) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== '' && v !== undefined && v !== null) query.set(k, String(v));
  });
  const res = await api.get(`/reviews/admin?${query.toString()}`);
  return res.data.data;
};

const fetchReviewsAnalytics = async () => {
  const res = await api.get('/reviews/admin/analytics');
  return res.data.data;
};

const STATUS_TAG: Record<string, string> = {
  approved: 'rp-tag--confirmed',
  featured: 'rp-tag--warning',
  rejected: 'rp-tag--cancelled',
  pending: 'rp-tag--pending',
};

type StatusTab = 'all' | 'pending' | 'approved' | 'featured' | 'rejected';

export default function ReviewsManagementPage() {
  const queryClient = useQueryClient();
  const [view, setView] = useState<'moderation' | 'featured'>('moderation');
  const [activeTab, setActiveTab] = useState<StatusTab>('pending');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState<number | ''>('');
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const { data: analytics } = useQuery({
    queryKey: ['reviews-analytics'],
    queryFn: fetchReviewsAnalytics,
  });

  const listParams = useMemo(() => ({
    ...(activeTab !== 'all' ? { status: activeTab } : {}),
    page,
    limit: 20,
    ...(search ? { search } : {}),
    ...(ratingFilter ? { rating: ratingFilter } : {}),
    ...(flaggedOnly ? { hasFlags: true } : {}),
    ...(dateFrom ? { dateFrom } : {}),
    ...(dateTo ? { dateTo } : {}),
  }), [activeTab, page, search, ratingFilter, flaggedOnly, dateFrom, dateTo]);

  const { data: reviewsData, isLoading: reviewsLoading } = useQuery({
    queryKey: ['admin-reviews', listParams],
    queryFn: () => fetchAdminReviews(listParams),
    enabled: view === 'moderation',
  });

  const { data: featuredData, isLoading: featuredLoading } = useQuery({
    queryKey: ['admin-featured-reviews'],
    queryFn: () => fetchAdminReviews({ status: 'featured', page: 1, limit: 50 }),
    enabled: view === 'featured',
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
    queryClient.invalidateQueries({ queryKey: ['admin-featured-reviews'] });
    queryClient.invalidateQueries({ queryKey: ['reviews-analytics'] });
  };

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/reviews/admin/${id}/status`, { status }),
    onSuccess: () => {
      invalidate();
      toast.success('Review status updated');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to update status');
    },
  });

  const bulkMutation = useMutation({
    mutationFn: ({ ids, status }: { ids: string[]; status: string }) =>
      api.patch('/reviews/admin/bulk-status', { ids, status }),
    onSuccess: () => {
      setSelected(new Set());
      invalidate();
      toast.success('Bulk update complete');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Bulk update failed');
    },
  });

  const addReplyMutation = useMutation({
    mutationFn: ({ id, text }: { id: string; text: string }) =>
      api.post(`/reviews/admin/${id}/reply`, { text, replierName: 'METRO Kitchen' }),
    onSuccess: () => {
      invalidate();
      toast.success('Reply published');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to add reply');
    },
  });

  const deleteReviewMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/reviews/admin/${id}`, { data: { confirm: true } }),
    onSuccess: () => {
      invalidate();
      toast.success('Review deleted');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to delete review');
    },
  });

  const reorderMutation = useMutation({
    mutationFn: (orderedIds: string[]) =>
      api.put('/reviews/admin/featured/reorder', { orderedIds }),
    onSuccess: () => {
      invalidate();
      toast.success('Featured order saved');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to reorder');
    },
  });

  const reviews = reviewsData?.reviews || [];
  const featuredReviews = useMemo(() => {
    const list = [...(featuredData?.reviews || [])];
    return list.sort((a: any, b: any) => (a.featuredOrder || 0) - (b.featuredOrder || 0));
  }, [featuredData]);

  const [featuredOrder, setFeaturedOrder] = useState<any[]>([]);
  React.useEffect(() => {
    setFeaturedOrder(featuredReviews);
  }, [featuredReviews]);

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === reviews.length) setSelected(new Set());
    else setSelected(new Set(reviews.map((r: any) => r.id || r._id)));
  };

  const onDragStart = (index: number) => setDragIndex(index);
  const onDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (dragIndex === null || dragIndex === index) return;
    setFeaturedOrder((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragIndex, 1);
      next.splice(index, 0, moved);
      return next;
    });
    setDragIndex(index);
  };
  const onDragEnd = () => {
    setDragIndex(null);
    reorderMutation.mutate(featuredOrder.map((r: any) => r.id || r._id));
  };

  const tabs: { key: StatusTab; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'pending', label: 'Pending' },
    { key: 'approved', label: 'Approved' },
    { key: 'featured', label: 'Featured' },
    { key: 'rejected', label: 'Rejected' },
  ];

  return (
    <div className="rp-page">
      <div className="rp-page-header">
        <div>
          <h1 className="rp-page-title">Reviews</h1>
          <p className="rp-page-subtitle">
            Moderate verified purchase reviews, reply to guests, and feature standouts.
          </p>
        </div>
        <div className="rp-header-actions">
          <button
            className={`rp-btn ${view === 'moderation' ? 'rp-btn--primary' : 'rp-btn--outline'}`}
            onClick={() => setView('moderation')}
          >
            Moderation
          </button>
          <button
            className={`rp-btn ${view === 'featured' ? 'rp-btn--primary' : 'rp-btn--outline'}`}
            onClick={() => setView('featured')}
          >
            Featured Manager
          </button>
        </div>
      </div>

      {analytics && (
        <div className="rp-stats-grid">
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
            <div className="rp-stat-icon rp-accent--gold">
              <Star size={20} />
            </div>
            <div className="rp-stat-info">
              <span className="rp-stat-label">Average Rating</span>
              <span className="rp-stat-value">{analytics.averageRating}</span>
            </div>
          </div>
          <div className="rp-stat-card">
            <div className="rp-stat-icon rp-accent--orange">
              <CheckCircle size={20} />
            </div>
            <div className="rp-stat-info">
              <span className="rp-stat-label">Pending Approval</span>
              <span className="rp-stat-value">{analytics.pendingCount}</span>
            </div>
          </div>
          <div className="rp-stat-card">
            <div className="rp-stat-icon rp-accent--orange">
              <Flag size={20} />
            </div>
            <div className="rp-stat-info">
              <span className="rp-stat-label">Flagged Reviews</span>
              <span className="rp-stat-value">{analytics.flaggedCount}</span>
            </div>
          </div>
        </div>
      )}

      {view === 'featured' ? (
        <div className="rp-card">
          <div className="rp-card-header">
            <h2 className="rp-card-title">Featured Reviews</h2>
            <p className="rp-page-subtitle" style={{ margin: 0 }}>
              Drag to reorder how featured reviews appear on the public page.
            </p>
          </div>
          <div className="rp-card-body">
            {featuredLoading ? (
              <div className="rp-empty-sm">Loading featured reviews…</div>
            ) : featuredOrder.length === 0 ? (
              <div className="rp-empty-small">No featured reviews yet. Feature one from Moderation.</div>
            ) : (
              <div className="rp-review-list">
                {featuredOrder.map((review: any, index: number) => (
                  <div
                    key={review.id || review._id}
                    className="rp-review-card"
                    draggable
                    onDragStart={() => onDragStart(index)}
                    onDragOver={(e) => onDragOver(e, index)}
                    onDragEnd={onDragEnd}
                    style={{ cursor: 'grab', opacity: dragIndex === index ? 0.7 : 1 }}
                  >
                    <div className="rp-review-top">
                      <div className="rp-item-info">
                        <div className="rp-item-name">
                          #{index + 1} · {review.isAnonymous ? 'Anonymous' : (review.guestName || review.customerName)}
                          {' · '}{review.menuItemName}
                        </div>
                        <div className="rp-review-stars">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              size={14}
                              fill={i < review.rating ? 'var(--gold)' : 'none'}
                              color={i < review.rating ? 'var(--gold)' : 'var(--border)'}
                            />
                          ))}
                        </div>
                      </div>
                      <button
                        className="rp-btn rp-btn--ghost rp-btn--sm"
                        onClick={() => updateStatusMutation.mutate({ id: review.id || review._id, status: 'approved' })}
                      >
                        Unfeature
                      </button>
                    </div>
                    <p className="rp-review-text">"{review.reviewText}"</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="rp-tabs">
            {tabs.map((t) => (
              <button
                key={t.key}
                className={`rp-tab ${activeTab === t.key ? 'rp-tab--active' : ''}`}
                onClick={() => { setActiveTab(t.key); setPage(1); setSelected(new Set()); }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="rp-card">
            <div className="rp-toolbar" style={{ flexWrap: 'wrap', gap: 12 }}>
              <div className="rp-search-box">
                <Search size={16} />
                <input
                  type="text"
                  placeholder="Search customer or food…"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                />
              </div>
              <select
                className="rp-input"
                style={{ width: 'auto' }}
                value={ratingFilter}
                onChange={(e) => {
                  setRatingFilter(e.target.value ? Number(e.target.value) : '');
                  setPage(1);
                }}
              >
                <option value="">All ratings</option>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>{n}★</option>
                ))}
              </select>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 'var(--text-sm)' }}>
                <input
                  type="checkbox"
                  checked={flaggedOnly}
                  onChange={(e) => { setFlaggedOnly(e.target.checked); setPage(1); }}
                />
                Flagged only
              </label>
              <input
                type="date"
                className="rp-input"
                style={{ width: 'auto' }}
                value={dateFrom}
                onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
              />
              <input
                type="date"
                className="rp-input"
                style={{ width: 'auto' }}
                value={dateTo}
                onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
              />
            </div>

            {selected.size > 0 && (
              <div className="rp-toolbar" style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  {selected.size} selected
                </span>
                <button
                  className="rp-btn rp-btn--outline rp-btn--sm"
                  onClick={() => bulkMutation.mutate({ ids: [...selected], status: 'approved' })}
                >
                  <CheckCircle size={14} /> Bulk Approve
                </button>
                <button
                  className="rp-btn rp-btn--outline rp-btn--sm"
                  onClick={() => bulkMutation.mutate({ ids: [...selected], status: 'rejected' })}
                >
                  <XCircle size={14} /> Bulk Reject
                </button>
              </div>
            )}

            <div className="rp-card-body">
              {reviewsLoading ? (
                <div className="rp-empty-sm">Loading reviews…</div>
              ) : !reviews.length ? (
                <div className="rp-empty-small">No reviews match these filters.</div>
              ) : (
                <>
                  <div style={{ marginBottom: 12 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 'var(--text-sm)' }}>
                      <input
                        type="checkbox"
                        checked={selected.size === reviews.length && reviews.length > 0}
                        onChange={toggleSelectAll}
                      />
                      Select all on this page
                    </label>
                  </div>
                  <div className="rp-review-list">
                    {reviews.map((review: any) => {
                      const id = review.id || review._id;
                      return (
                        <ReviewAdminCard
                          key={id}
                          review={review}
                          selected={selected.has(id)}
                          expanded={expandedId === id}
                          onToggleSelect={() => toggleSelect(id)}
                          onToggleExpand={() => setExpandedId(expandedId === id ? null : id)}
                          onUpdateStatus={(status) => updateStatusMutation.mutate({ id, status })}
                          onReply={(text) => addReplyMutation.mutate({ id, text })}
                          onDelete={() => {
                            if (window.confirm('Permanently delete this review? This cannot be undone.')) {
                              deleteReviewMutation.mutate(id);
                            }
                          }}
                        />
                      );
                    })}
                  </div>
                </>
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
        </>
      )}
    </div>
  );
}

function ReviewAdminCard({
  review,
  selected,
  expanded,
  onToggleSelect,
  onToggleExpand,
  onUpdateStatus,
  onReply,
  onDelete,
}: {
  review: any;
  selected: boolean;
  expanded: boolean;
  onToggleSelect: () => void;
  onToggleExpand: () => void;
  onUpdateStatus: (s: string) => void;
  onReply: (t: string) => void;
  onDelete: () => void;
}) {
  const [replyText, setReplyText] = useState('');
  const [showReplyInput, setShowReplyInput] = useState(false);
  const name = review.isAnonymous ? 'Anonymous' : (review.guestName || review.customerName || 'Customer');
  const flags: string[] = review.sentimentFlags || [];
  const isFlagged = review.sentimentScore === 'flagged' || review.sentimentScore === 'negative' || flags.length > 0;
  const preview = (review.reviewText || '').slice(0, 120);

  return (
    <div className="rp-review-card">
      <div className="rp-review-top">
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', flex: 1 }}>
          <input type="checkbox" checked={selected} onChange={onToggleSelect} style={{ marginTop: 4 }} />
          <div className="rp-item-cell">
            {review.menuItemImage && (
              <div className="rp-item-thumb">
                <img src={review.menuItemImage} alt="" />
              </div>
            )}
            <div className="rp-item-info">
              <div className="rp-item-name" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {name}
                {review.isVerifiedPurchase && <ShieldCheck size={14} className="rp-text-green" />}
              </div>
              <div className="rp-item-meta">
                {review.menuItemName} · Order #{review.orderNumber} ·{' '}
                {review.createdAt
                  ? formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })
                  : '—'}
              </div>
              <div className="rp-review-stars">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={14}
                    fill={i < review.rating ? 'var(--gold)' : 'none'}
                    color={i < review.rating ? 'var(--gold)' : 'var(--border)'}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center' }}>
          {isFlagged && (
            <span className="rp-tag rp-tag--cancelled">
              <Flag size={10} style={{ marginRight: 4 }} /> Flagged
            </span>
          )}
          <span className={`rp-tag ${STATUS_TAG[review.status] || 'rp-tag--pending'}`}>
            {review.status}
          </span>
          <button className="rp-icon-btn" onClick={onToggleExpand} title={expanded ? 'Collapse' : 'Expand'}>
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      <p className="rp-review-text">
        "{expanded ? review.reviewText : preview}{!expanded && (review.reviewText || '').length > 120 ? '…' : ''}"
      </p>

      {expanded && (
        <>
          {review.photoUrl && (
            <img src={review.photoUrl} alt="Review" className="rp-review-photo" />
          )}
          {flags.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {flags.map((f) => (
                <span key={f} className="rp-tag rp-tag--pending">{f}</span>
              ))}
            </div>
          )}
        </>
      )}

      {review.adminReply?.text ? (
        <div className="rp-review-reply">
          <div className="rp-review-reply-label">
            Restaurant Response · {review.adminReply.replierName || 'METRO Kitchen'}
          </div>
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
            placeholder="Type your public response…"
          />
          <button
            className="rp-btn rp-btn--primary rp-btn--sm"
            onClick={() => {
              if (!replyText.trim()) return;
              onReply(replyText.trim());
              setShowReplyInput(false);
              setReplyText('');
            }}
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
          {review.status !== 'featured' && (
            <button className="rp-btn rp-btn--outline rp-btn--sm" onClick={() => onUpdateStatus('featured')}>
              <Star size={14} /> Feature
            </button>
          )}
          {review.status === 'featured' && (
            <button className="rp-btn rp-btn--ghost rp-btn--sm" onClick={() => onUpdateStatus('approved')}>
              Unfeature
            </button>
          )}
          {review.status !== 'rejected' && (
            <button className="rp-btn rp-btn--outline rp-btn--sm" onClick={() => onUpdateStatus('rejected')}>
              <XCircle size={14} /> Reject
            </button>
          )}
        </div>
        <div className="rp-action-group">
          {!review.adminReply?.text && !showReplyInput && (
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

import { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import reviewsApi from '@/lib/reviewsApi';
import { motion } from 'framer-motion';
import { Star, ShieldCheck, MessageCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import SEO from '@/components/seo/SEO';
import './ReviewsPage.css';

const STAR_GOLD = '#F4A261';

export default function ReviewsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const itemFromUrl = searchParams.get('item') || '';

  const [reviews, setReviews] = useState<any[]>([]);
  const [featuredReviews, setFeaturedReviews] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeRating, setActiveRating] = useState<number | null>(null);
  const [menuItemId, setMenuItemId] = useState(itemFromUrl);
  const [sort, setSort] = useState('recent');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    if (itemFromUrl) setMenuItemId(itemFromUrl);
  }, [itemFromUrl]);

  const fetchReviews = async (pageNum = 1, isLoadMore = false) => {
    try {
      if (pageNum === 1) setLoading(true);
      else setLoadingMore(true);

      const params = new URLSearchParams({
        page: pageNum.toString(),
        limit: '12',
        sort: sort === 'highest' ? 'highest' : sort === 'helpful' ? 'helpful' : 'recent',
      });
      if (activeRating) params.append('rating', activeRating.toString());
      if (menuItemId) params.append('menuItemId', menuItemId);

      const res = await reviewsApi.get(`/?${params.toString()}`);
      const payload = res.data.data;
      const list = (payload.reviews || []).filter((r: any) => r.status !== 'featured');

      if (isLoadMore) setReviews((prev) => [...prev, ...list]);
      else setReviews(list);

      setStats(payload.stats);
      if (payload.menuItems) setMenuItems(payload.menuItems);
      setHasMore(pageNum < (payload.pagination?.totalPages || 1));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const fetchFeatured = async () => {
    try {
      const res = await reviewsApi.get('/?featured=true&limit=6');
      setFeaturedReviews(res.data.data.reviews || []);
      if (!stats) setStats(res.data.data.stats);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchFeatured();
  }, []);

  useEffect(() => {
    setPage(1);
    fetchReviews(1);
  }, [activeRating, sort, menuItemId]);

  const loadMore = () => {
    if (!loadingMore && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchReviews(nextPage, true);
    }
  };

  const onSelectItem = (id: string) => {
    setMenuItemId(id);
    if (id) setSearchParams({ item: id });
    else setSearchParams({});
  };

  const breakdown = useMemo(() => {
    const b = stats?.ratingBreakdown || { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 };
    const total = stats?.totalReviews || 0;
    return [5, 4, 3, 2, 1].map((star) => {
      const count = b[String(star)] || 0;
      return { star, count, pct: total > 0 ? Math.round((count / total) * 100) : 0 };
    });
  }, [stats]);

  return (
    <>
      <SEO
        title="Customer Reviews"
        description="Read verified customer reviews of METRO Kitchen dishes. Real feedback from guests who ordered with us."
        canonical="/reviews"
      />
      <Navbar />

      <main className="reviews-page">
        <section className="reviews-hero">
          <div className="reviews-hero__glow" />
          <div className="reviews-hero__inner">
            <p className="reviews-hero__eyebrow">METRO Kitchen</p>
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              className="reviews-hero__title"
            >
              What Our Customers Say
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15 }}
              className="reviews-hero__sub"
            >
              Honest feedback from verified purchases so you know what to order next.
            </motion.p>

            {/* {stats && (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="reviews-stats"
              >
                <span><strong>{stats.totalReviews}</strong> Reviews</span>
                <span className="reviews-stats__dot" />
                <span className="reviews-stats__rating">
                  <strong>{stats.averageRating}</strong>
                  <Star size={16} fill={STAR_GOLD} color={STAR_GOLD} />
                  Average Rating
                </span>
                <span className="reviews-stats__dot" />
                <span><strong>{stats.verifiedCount}</strong> Verified Purchases</span>
              </motion.div>
            )} */}

            {stats && stats.totalReviews > 0 && (
              <div className="reviews-breakdown">
                {breakdown.map(({ star, count, pct }) => (
                  <button
                    key={star}
                    type="button"
                    className={`reviews-breakdown__row ${activeRating === star ? 'is-active' : ''}`}
                    onClick={() => setActiveRating(activeRating === star ? null : star)}
                  >
                    <span className="reviews-breakdown__label">{star}★</span>
                    <div className="reviews-breakdown__track">
                      <div className="reviews-breakdown__fill" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="reviews-breakdown__pct">{pct}%</span>
                    <span className="reviews-breakdown__count">{count}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        <div className="reviews-body container-wide">
          {featuredReviews.length > 0 && (
            <section className="reviews-section">
              <h2 className="reviews-section__title">
                <Star size={22} fill={STAR_GOLD} color={STAR_GOLD} />
                Featured Reviews
              </h2>
              <div className="reviews-grid reviews-grid--featured">
                {featuredReviews.map((review, i) => (
                  <ReviewCard key={review.id} review={review} index={i} featured />
                ))}
              </div>
            </section>
          )}

          <section className="reviews-section">
            <div className="reviews-section__header">
              <h2 className="reviews-section__title">All Reviews</h2>
              <div className="reviews-filters">
                <div className="reviews-filters__stars">
                  <button
                    type="button"
                    className={!activeRating ? 'is-active' : ''}
                    onClick={() => setActiveRating(null)}
                  >
                    All Stars
                  </button>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={activeRating === n ? 'is-active' : ''}
                      onClick={() => setActiveRating(n)}
                    >
                      {n}★
                    </button>
                  ))}
                </div>

                <select
                  value={menuItemId}
                  onChange={(e) => onSelectItem(e.target.value)}
                  className="reviews-filters__select"
                  aria-label="Filter by food item"
                >
                  <option value="">All dishes</option>
                  {menuItems.map((m) => (
                    <option key={m.id} value={m.id}>{m.name} ({m.count})</option>
                  ))}
                </select>

                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="reviews-filters__select"
                  aria-label="Sort reviews"
                >
                  <option value="recent">Most Recent</option>
                  <option value="highest">Highest Rated</option>
                  <option value="helpful">Most Helpful</option>
                </select>
              </div>
            </div>

            {loading && page === 1 ? (
              <div className="reviews-grid">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="reviews-skeleton" />
                ))}
              </div>
            ) : reviews.length > 0 ? (
              <>
                <div className="reviews-grid">
                  {reviews.map((review, i) => (
                    <ReviewCard key={review.id} review={review} index={i} />
                  ))}
                </div>
                {hasMore && (
                  <div className="reviews-load-more">
                    <button type="button" onClick={loadMore} disabled={loadingMore}>
                      {loadingMore ? 'Loading…' : 'Load More'}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="reviews-empty">
                <div className="reviews-empty__icon">★</div>
                <h3>Be the first to review!</h3>
                <p>Order something delicious, and share how it tasted.</p>
                <Link to="/menu" className="reviews-empty__cta">Browse the Menu</Link>
              </div>
            )}
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}

function ReviewCard({
  review,
  index,
  featured = false,
}: {
  review: any;
  index: number;
  featured?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const text = review.reviewText || '';
  const isLong = text.length > 150;
  const shown = expanded || !isLong ? text : `${text.slice(0, 150)}…`;

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 8) * 0.05 }}
      className={`review-card ${featured ? 'review-card--featured' : ''}`}
    >
      <div className="review-card__top">
        <div>
          <div className="review-card__name">
            {review.displayName}
            {review.isVerifiedPurchase && (
              <span className="review-card__verified">
                <ShieldCheck size={12} /> Verified Purchase
              </span>
            )}
          </div>
          <div className="review-card__date">
            {formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })}
          </div>
        </div>
        <div className="review-card__stars" aria-label={`${review.rating} stars`}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Star
              key={i}
              size={14}
              fill={i <= review.rating ? STAR_GOLD : 'transparent'}
              color={i <= review.rating ? STAR_GOLD : '#4A5568'}
            />
          ))}
        </div>
      </div>

      <div className="review-card__dish">
        {review.menuItemImage && (
          <img src={review.menuItemImage} alt="" />
        )}
        <span>{review.menuItemName}</span>
      </div>

      {text && (
        <p className="review-card__text">
          “{shown}”
          {isLong && (
            <button type="button" onClick={() => setExpanded(!expanded)}>
              {expanded ? 'Show less' : 'Read more'}
            </button>
          )}
        </p>
      )}

      {review.photoUrl && (
        <img src={review.photoUrl} alt="Customer food photo" className="review-card__photo" />
      )}

      {review.adminReply && (
        <div className="review-card__reply">
          <div className="review-card__reply-label">
            <MessageCircle size={12} /> Restaurant Response
          </div>
          <p>“{review.adminReply.text}”</p>
        </div>
      )}

      {featured && (
        <div className="review-card__featured-badge">
          <Star size={12} fill={STAR_GOLD} color={STAR_GOLD} /> Featured
        </div>
      )}
    </motion.article>
  );
}

import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import reviewsApi from '@/lib/reviewsApi';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Camera, CheckCircle, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import './ReviewSubmissionPage.css';

const STAR_GOLD = '#F4A261';

const PLACEHOLDERS = [
  'Was it hot when it arrived?',
  'How was the taste?',
  'Would you order it again?',
  'What did you love about it?',
  'Any suggestions for next time?',
];

export default function ReviewSubmissionPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [orderInfo, setOrderInfo] = useState<any>(null);
  const [reviews, setReviews] = useState<Record<string, {
    rating: number;
    reviewText: string;
    photoUrl: string;
    photoPublicId: string;
  }>>({});
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % PLACEHOLDERS.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!token) {
      setError('invalid');
      setLoading(false);
      return;
    }

    reviewsApi.get(`/verify/${token}`)
      .then((res) => {
        const { valid, expired, alreadyReviewed, alreadySubmitted, order } = res.data.data;
        if (alreadyReviewed || alreadySubmitted) {
          setSubmitted(true);
          setOrderInfo(order);
        } else if (expired || !valid) {
          setError('invalid');
        } else {
          setOrderInfo(order);
          const initial: typeof reviews = {};
          order.items.forEach((item: any) => {
            initial[item.menuItemId] = {
              rating: 0, reviewText: '', photoUrl: '', photoPublicId: '',
            };
          });
          setReviews(initial);
        }
      })
      .catch(() => setError('invalid'))
      .finally(() => setLoading(false));
  }, [token]);

  const handleRating = (itemId: string, rating: number) => {
    setReviews((prev) => ({
      ...prev,
      [itemId]: { ...prev[itemId], rating: prev[itemId].rating === rating ? 0 : rating },
    }));
  };

  const handleTextChange = (itemId: string, text: string) => {
    setReviews((prev) => ({
      ...prev,
      [itemId]: { ...prev[itemId], reviewText: text },
    }));
  };

  const handlePhotoUpload = async (itemId: string, file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB');
      return;
    }

    const toastId = toast.loading('Uploading photo…');
    try {
      const formData = new FormData();
      formData.append('photo', file);
      const res = await reviewsApi.post('/upload-photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setReviews((prev) => ({
        ...prev,
        [itemId]: {
          ...prev[itemId],
          photoUrl: res.data.data.url,
          photoPublicId: res.data.data.publicId || '',
        },
      }));
      toast.success('Photo uploaded!', { id: toastId });
    } catch {
      toast.error('Failed to upload photo', { id: toastId });
    }
  };

  const handleSubmit = async () => {
    const reviewsToSubmit = Object.entries(reviews)
      .filter(([, data]) => data.rating > 0)
      .map(([menuItemId, data]) => ({
        menuItemId,
        rating: data.rating,
        reviewText: data.reviewText,
        photoUrl: data.photoUrl,
        photoPublicId: data.photoPublicId,
      }));

    if (reviewsToSubmit.length === 0) {
      toast.error('Please rate at least one item');
      return;
    }

    setSubmitting(true);
    try {
      await reviewsApi.post('/', {
        token,
        reviews: reviewsToSubmit,
        isAnonymous,
      });
      confetti({
        particleCount: 120,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#F4A261', '#C5A47E', '#FAF8F5', '#4ADE80'],
      });
      setSubmitted(true);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to submit review');
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const hasAnyRating = Object.values(reviews).some((r) => r.rating > 0);
  const firstName = orderInfo?.guestName?.split(/\s+/)[0] || 'friend';

  if (loading) {
    return (
      <div className="review-submit review-submit--center">
        <Loader2 className="review-submit__spinner" size={40} />
        <p>Verifying your review link…</p>
      </div>
    );
  }

  if (error === 'invalid' && !submitted) {
    return (
      <div className="review-submit review-submit--center">
        <div className="review-submit__panel">
          <div className="review-submit__emoji">🔗</div>
          <h1>This review link is no longer valid</h1>
          <p>
            Links expire after 7 days, or may have already been used. We’d still love to cook for you again.
          </p>
          <Link to="/menu" className="review-submit__btn">Browse the Menu</Link>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="review-submit review-submit--center">
        <motion.div
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="review-submit__panel"
        >
          <div className="review-submit__success-icon">
            <CheckCircle size={40} />
          </div>
          <h1>Thank you, {firstName}! 🎉</h1>
          <p>
            Your review helps other customers and helps us cook better for you.
          </p>
          <Link to="/menu" className="review-submit__btn">Order again</Link>
          <Link to="/reviews" className="review-submit__btn review-submit__btn--ghost">
            See all reviews
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="review-submit">
      <div className="review-submit__inner">
        <motion.header
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="review-submit__header"
        >
          <p className="review-submit__brand">METRO Kitchen</p>
          <h1>Hi {firstName}! How was your order #{orderInfo?.orderNumber}?</h1>
          <p>Tap the stars for each dish — it takes less than a minute.</p>
        </motion.header>

        <div className="review-submit__items">
          {orderInfo?.items.map((item: any) => (
            <div key={item.menuItemId} className="review-item">
              <div className="review-item__head">
                {item.image ? (
                  <img src={item.image} alt="" className="review-item__img" />
                ) : (
                  <div className="review-item__img review-item__img--placeholder" />
                )}
                <div>
                  <h3>{item.name}</h3>
                  {item.category && <span>{item.category}</span>}
                </div>
              </div>

              <div className="review-item__stars" role="group" aria-label={`Rate ${item.name}`}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => handleRating(item.menuItemId, star)}
                    className="review-item__star-btn"
                    aria-label={`${star} star${star > 1 ? 's' : ''}`}
                  >
                    <Star
                      size={40}
                      fill={(reviews[item.menuItemId]?.rating || 0) >= star ? STAR_GOLD : 'transparent'}
                      color={(reviews[item.menuItemId]?.rating || 0) >= star ? STAR_GOLD : '#3D4A5C'}
                    />
                  </button>
                ))}
              </div>

              <AnimatePresence>
                {(reviews[item.menuItemId]?.rating || 0) > 0 && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="review-item__extra"
                  >
                    <textarea
                      value={reviews[item.menuItemId]?.reviewText || ''}
                      onChange={(e) => handleTextChange(item.menuItemId, e.target.value)}
                      placeholder={PLACEHOLDERS[placeholderIndex]}
                      maxLength={500}
                      rows={3}
                    />
                    <div className="review-item__char">
                      {(reviews[item.menuItemId]?.reviewText || '').length}/500
                    </div>

                    {reviews[item.menuItemId]?.photoUrl ? (
                      <div className="review-item__photo-preview">
                        <img src={reviews[item.menuItemId].photoUrl} alt="Your food" />
                        <button
                          type="button"
                          onClick={() => setReviews((prev) => ({
                            ...prev,
                            [item.menuItemId]: { ...prev[item.menuItemId], photoUrl: '', photoPublicId: '' },
                          }))}
                        >
                          ×
                        </button>
                      </div>
                    ) : (
                      <>
                        <input
                          type="file"
                          id={`photo-${item.menuItemId}`}
                          className="sr-only"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handlePhotoUpload(item.menuItemId, file);
                          }}
                        />
                        <label htmlFor={`photo-${item.menuItemId}`} className="review-item__photo-btn">
                          <Camera size={16} />
                          Add a photo of your food
                        </label>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>

        <div className="review-submit__anon">
          <h3>How would you like to appear?</h3>
          <div className="review-submit__anon-grid">
            <button
              type="button"
              className={!isAnonymous ? 'is-active' : ''}
              onClick={() => setIsAnonymous(false)}
            >
              <strong>Use my name</strong>
              <span>{orderInfo?.guestName || 'Guest'}</span>
            </button>
            <button
              type="button"
              className={isAnonymous ? 'is-active' : ''}
              onClick={() => setIsAnonymous(true)}
            >
              <strong>Stay anonymous</strong>
              <span>Anonymous Customer</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          className="review-submit__btn review-submit__btn--full"
          disabled={!hasAnyRating || submitting}
          onClick={handleSubmit}
        >
          {submitting ? <Loader2 className="review-submit__spinner" size={22} /> : 'Submit My Review'}
        </button>
      </div>
    </div>
  );
}

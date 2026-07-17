import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import api from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Camera, CheckCircle, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';

const PLACEHOLDERS = [
  "How was the taste? 🌶️",
  "Was it hot when it arrived? 🔥",
  "Would you order this again? 😋",
  "What did you love about it? ❤️",
  "Any suggestions for improvement?"
];

export default function ReviewSubmissionPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [orderInfo, setOrderInfo] = useState<any>(null);
  
  const [reviews, setReviews] = useState<Record<string, { rating: number; reviewText: string; photoUrl: string }>>({});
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

    api.get(`/restaurant/public/reviews/verify/${token}`)
      .then((res) => {
        const { valid, expired, alreadySubmitted, order } = res.data.data;
        if (alreadySubmitted) {
          setSubmitted(true);
        } else if (expired || !valid) {
          setError('invalid');
        } else {
          setOrderInfo(order);
          // Initialize empty review states
          const initialReviews: any = {};
          order.items.forEach((item: any) => {
            initialReviews[item.menuItemId] = { rating: 0, reviewText: '', photoUrl: '' };
          });
          setReviews(initialReviews);
        }
      })
      .catch((err) => {
        console.error(err);
        setError('invalid');
      })
      .finally(() => setLoading(false));
  }, [token]);

  const handleRating = (itemId: string, rating: number) => {
    setReviews(prev => ({
      ...prev,
      [itemId]: { ...prev[itemId], rating: prev[itemId].rating === rating ? 0 : rating }
    }));
  };

  const handleTextChange = (itemId: string, text: string) => {
    setReviews(prev => ({
      ...prev,
      [itemId]: { ...prev[itemId], reviewText: text }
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

    const toastId = toast.loading('Uploading photo...');
    try {
      const formData = new FormData();
      formData.append('photo', file);
      const res = await api.post('/restaurant/public/reviews/upload-photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setReviews(prev => ({
        ...prev,
        [itemId]: { ...prev[itemId], photoUrl: res.data.data.url }
      }));
      toast.success('Photo uploaded!', { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error('Failed to upload photo', { id: toastId });
    }
  };

  const handleSubmit = async () => {
    const reviewsToSubmit = Object.entries(reviews)
      .filter(([_, data]) => data.rating > 0)
      .map(([menuItemId, data]) => ({
        menuItemId,
        rating: data.rating,
        reviewText: data.reviewText,
        photoUrl: data.photoUrl,
      }));

    if (reviewsToSubmit.length === 0) {
      toast.error('Please rate at least one item');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/restaurant/public/reviews', {
        token,
        reviews: reviewsToSubmit,
        isAnonymous
      });
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#E63946', '#F1FAEE', '#A8DADC', '#457B9D', '#1D3557']
      });
      setSubmitted(true);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const hasAnyRating = Object.values(reviews).some(r => r.rating > 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center p-4">
        <Loader2 className="w-12 h-12 text-primary-500 animate-spin mb-4" />
        <p className="text-neutral-400 font-medium">Verifying your review link...</p>
      </div>
    );
  }

  if (error === 'invalid' && !submitted) {
    return (
      <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-neutral-900 rounded-2xl p-8 text-center border border-neutral-800">
          <div className="w-20 h-20 bg-neutral-800 rounded-full flex items-center justify-center mx-auto mb-6">
            <span className="text-4xl">😔</span>
          </div>
          <h1 className="text-2xl font-bold text-white mb-3">Link Expired</h1>
          <p className="text-neutral-400 mb-6">
            This review link has expired or is no longer valid. Review links are valid for 7 days after your order.
          </p>
          <Link to="/menu" className="block w-full py-4 bg-primary-600 hover:bg-primary-500 text-white rounded-xl font-medium transition-colors">
            Order Again
          </Link>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center p-4">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="max-w-md w-full bg-neutral-900 rounded-2xl p-8 text-center border border-neutral-800"
        >
          <div className="w-20 h-20 bg-green-500/20 text-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-3">Thank you, {orderInfo?.guestName || 'friend'}! 🎉</h1>
          <p className="text-neutral-400 mb-8">
            Your review is being reviewed by our team and will be published shortly.
          </p>
          <div className="space-y-3">
            <Link to="/menu" className="block w-full py-4 bg-primary-600 hover:bg-primary-500 text-white rounded-xl font-medium transition-colors">
              Order Again
            </Link>
            <Link to="/reviews" className="block w-full py-4 bg-neutral-800 hover:bg-neutral-700 text-white rounded-xl font-medium transition-colors">
              See All Reviews
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-white py-12 px-4">
      <div className="max-w-[480px] mx-auto w-full">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold mb-2">Hi {orderInfo?.guestName || 'there'}! 👋</h1>
          <p className="text-neutral-400">
            How was your order <span className="text-white font-medium">#{orderInfo?.orderNumber}</span> from Zine Kitchen?
          </p>
        </motion.div>

        <div className="space-y-6 mb-10">
          {orderInfo?.items.map((item: any) => (
            <div key={item.menuItemId} className="bg-neutral-900 rounded-2xl p-6 border border-neutral-800">
              <div className="flex items-center gap-4 mb-6">
                <img 
                  src={item.image || '/placeholder-food.jpg'} 
                  alt={item.name} 
                  className="w-16 h-16 rounded-xl object-cover"
                />
                <div>
                  <h3 className="font-semibold text-lg">{item.name}</h3>
                  {item.category && <p className="text-sm text-neutral-500">{item.category}</p>}
                </div>
              </div>

              {/* Stars */}
              <div className="flex justify-between mb-6">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => handleRating(item.menuItemId, star)}
                    className="p-1 focus:outline-none transition-transform active:scale-90"
                  >
                    <Star 
                      className={`w-12 h-12 transition-colors ${
                        (reviews[item.menuItemId]?.rating || 0) >= star 
                          ? 'fill-yellow-400 text-yellow-400' 
                          : 'text-neutral-700'
                      }`} 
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
                    className="overflow-hidden"
                  >
                    <div className="space-y-4 pt-4 border-t border-neutral-800">
                      <div className="relative">
                        <textarea
                          value={reviews[item.menuItemId]?.reviewText || ''}
                          onChange={(e) => handleTextChange(item.menuItemId, e.target.value)}
                          placeholder={PLACEHOLDERS[placeholderIndex]}
                          className="w-full bg-neutral-950 border border-neutral-800 rounded-xl p-4 text-white placeholder:text-neutral-600 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 min-h-[100px] resize-none transition-all"
                          maxLength={500}
                        />
                        <div className="absolute bottom-3 right-3 text-xs text-neutral-500">
                          {(reviews[item.menuItemId]?.reviewText || '').length}/500
                        </div>
                      </div>

                      {reviews[item.menuItemId]?.photoUrl ? (
                        <div className="relative inline-block">
                          <img 
                            src={reviews[item.menuItemId].photoUrl} 
                            alt="Uploaded food" 
                            className="h-24 w-24 object-cover rounded-xl border border-neutral-700" 
                          />
                          <button 
                            onClick={() => setReviews(prev => ({ ...prev, [item.menuItemId]: { ...prev[item.menuItemId], photoUrl: '' } }))}
                            className="absolute -top-2 -right-2 bg-red-500 text-white w-6 h-6 rounded-full text-xs flex items-center justify-center"
                          >
                            ×
                          </button>
                        </div>
                      ) : (
                        <div>
                          <input 
                            type="file" 
                            id={`photo-${item.menuItemId}`} 
                            className="hidden" 
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handlePhotoUpload(item.menuItemId, file);
                            }}
                          />
                          <label 
                            htmlFor={`photo-${item.menuItemId}`}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded-lg cursor-pointer transition-colors text-sm font-medium"
                          >
                            <Camera className="w-4 h-4" />
                            Add a photo of your food
                          </label>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>

        <div className="mb-8">
          <h3 className="font-semibold text-lg mb-4">How would you like to appear?</h3>
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => setIsAnonymous(false)}
              className={`p-4 rounded-xl border text-left transition-colors ${!isAnonymous ? 'border-primary-500 bg-primary-500/10' : 'border-neutral-800 bg-neutral-900'}`}
            >
              <div className="font-medium text-white mb-1">Use my name</div>
              <div className="text-sm text-neutral-500">
                {orderInfo?.guestName ? (
                  orderInfo.guestName.split(' ')[0] + (orderInfo.guestName.split(' ').length > 1 ? ' ' + orderInfo.guestName.split(' ')[orderInfo.guestName.split(' ').length-1][0] + '.' : '')
                ) : 'Kwame A.'}
              </div>
            </button>
            <button
              onClick={() => setIsAnonymous(true)}
              className={`p-4 rounded-xl border text-left transition-colors ${isAnonymous ? 'border-primary-500 bg-primary-500/10' : 'border-neutral-800 bg-neutral-900'}`}
            >
              <div className="font-medium text-white mb-1">Stay anonymous</div>
              <div className="text-sm text-neutral-500">Anonymous Customer</div>
            </button>
          </div>
          
          <AnimatePresence>
            {isAnonymous && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden mt-4"
              >
                <div className="text-sm text-neutral-400 bg-neutral-900 p-4 rounded-xl">
                  Your identity is fully protected. We never reveal anonymous reviewers — only your rating and feedback are published.
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button
          disabled={!hasAnyRating || submitting}
          onClick={handleSubmit}
          className="w-full py-4 bg-primary-600 hover:bg-primary-500 disabled:bg-neutral-800 disabled:text-neutral-500 text-white rounded-xl font-bold text-lg transition-colors flex items-center justify-center gap-2"
        >
          {submitting ? (
            <Loader2 className="w-6 h-6 animate-spin" />
          ) : (
            'Submit My Review'
          )}
        </button>
      </div>
    </div>
  );
}

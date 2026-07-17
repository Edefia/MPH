import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { motion } from 'framer-motion';
import { Star, ShieldCheck, MessageCircle, ChevronDown } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [activeRating, setActiveRating] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'named' | 'anonymous'>('all');
  const [searchFood, setSearchFood] = useState('');
  const [sort, setSort] = useState('recent');
  
  // Pagination
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [featuredReviews, setFeaturedReviews] = useState<any[]>([]);

  const fetchReviews = async (pageNum = 1, isLoadMore = false) => {
    try {
      if (pageNum === 1) setLoading(true);
      else setLoadingMore(true);

      const params = new URLSearchParams({
        page: pageNum.toString(),
        limit: '12',
        sort: sort === 'highest' ? 'highest' : sort === 'lowest' ? 'lowest' : 'recent'
      });
      if (activeRating) params.append('rating', activeRating.toString());
      if (searchFood) params.append('menuItemId', searchFood); // Would need a way to search by name or pass ID, here we assume searchFood acts as a text filter later or is implemented in backend

      const res = await api.get(`/restaurant/public/reviews?${params.toString()}`);
      const newReviews = res.data.data.reviews.filter((r: any) => r.status !== 'featured'); // Only show approved here if we separate featured
      
      if (isLoadMore) {
        setReviews(prev => [...prev, ...newReviews]);
      } else {
        setReviews(newReviews);
      }
      
      setStats(res.data.data.stats);
      setHasMore(pageNum < res.data.data.pagination.totalPages);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const fetchFeatured = async () => {
    try {
      const res = await api.get('/restaurant/public/reviews?featured=true');
      setFeaturedReviews(res.data.data.reviews);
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
  }, [activeRating, sort, searchFood]);

  const loadMore = () => {
    if (!loadingMore && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchReviews(nextPage, true);
    }
  };

  // Derived filter for anon
  const filteredReviews = reviews.filter(r => {
    if (activeTab === 'named' && r.isAnonymous) return false;
    if (activeTab === 'anonymous' && !r.isAnonymous) return false;
    if (searchFood && !r.menuItemName.toLowerCase().includes(searchFood.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-neutral-950 text-white pb-20">
      {/* Hero Section */}
      <section className="relative pt-32 pb-16 px-4 overflow-hidden border-b border-neutral-900">
        <div className="absolute inset-0 bg-gradient-to-b from-primary-900/20 to-transparent pointer-events-none" />
        <div className="max-w-7xl mx-auto text-center relative z-10">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-bold mb-4"
          >
            What Our Customers Say
          </motion.h1>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="h-8 mb-8 text-neutral-400 text-lg"
          >
            Real reviews from verified customers
          </motion.div>
          
          {stats && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="inline-flex flex-wrap justify-center items-center gap-4 md:gap-8 bg-neutral-900/50 backdrop-blur-md border border-neutral-800 rounded-full px-6 md:px-8 py-3 md:py-4"
            >
              <div className="flex items-center gap-2">
                <span className="font-bold text-xl">{stats.totalReviews}</span>
                <span className="text-neutral-400">Reviews</span>
              </div>
              <div className="w-1 h-1 rounded-full bg-neutral-700" />
              <div className="flex items-center gap-2">
                <span className="font-bold text-xl text-yellow-400 flex items-center gap-1">
                  {stats.averageRating} <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                </span>
                <span className="text-neutral-400">Average</span>
              </div>
              <div className="w-1 h-1 rounded-full bg-neutral-700 hidden md:block" />
              <div className="flex items-center gap-2 hidden md:flex">
                <ShieldCheck className="w-5 h-5 text-green-500" />
                <span className="font-bold text-xl">{stats.verifiedCount}</span>
                <span className="text-neutral-400">Verified</span>
              </div>
            </motion.div>
          )}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 py-12 space-y-16">
        
        {/* Featured Reviews */}
        {featuredReviews.length > 0 && (
          <section>
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
              <Star className="w-6 h-6 text-yellow-400 fill-yellow-400" />
              <span className="bg-gradient-to-r from-yellow-400 to-yellow-200 bg-clip-text text-transparent">
                Featured Reviews
              </span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredReviews.map((review, i) => (
                <FeaturedReviewCard key={review.id} review={review} index={i} />
              ))}
            </div>
          </section>
        )}

        {/* All Reviews */}
        <section>
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
            <h2 className="text-2xl font-bold">All Reviews {stats && <span className="text-neutral-500 text-lg font-normal">({stats.totalReviews})</span>}</h2>
            
            <div className="flex flex-wrap items-center gap-3">
              {/* Star Filter */}
              <div className="flex bg-neutral-900 p-1 rounded-lg border border-neutral-800">
                <button 
                  onClick={() => setActiveRating(null)}
                  className={`px-3 py-1.5 rounded-md text-sm transition-colors ${!activeRating ? 'bg-primary-600 text-white' : 'text-neutral-400 hover:text-white'}`}
                >
                  All
                </button>
                {[5, 4, 3, 2, 1].map(num => (
                  <button 
                    key={num}
                    onClick={() => setActiveRating(num)}
                    className={`px-3 py-1.5 rounded-md text-sm transition-colors flex items-center gap-1 ${activeRating === num ? 'bg-primary-600 text-white' : 'text-neutral-400 hover:text-white'}`}
                  >
                    {num} <Star className="w-3 h-3 fill-current" />
                  </button>
                ))}
              </div>

              {/* Tabs */}
              <select 
                value={activeTab}
                onChange={(e) => setActiveTab(e.target.value as any)}
                className="bg-neutral-900 border border-neutral-800 text-white text-sm rounded-lg px-3 py-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="all">All Reviewers</option>
                <option value="named">Named only</option>
                <option value="anonymous">Including Anonymous</option>
              </select>

              {/* Sort */}
              <select 
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="bg-neutral-900 border border-neutral-800 text-white text-sm rounded-lg px-3 py-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="recent">Most Recent</option>
                <option value="highest">Highest Rated</option>
                <option value="lowest">Lowest Rated</option>
              </select>

              {/* Search */}
              <input 
                type="text"
                placeholder="Search food..."
                value={searchFood}
                onChange={(e) => setSearchFood(e.target.value)}
                className="bg-neutral-900 border border-neutral-800 text-white text-sm rounded-lg px-3 py-2 w-full md:w-48 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
          </div>

          {loading && page === 1 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="h-64 bg-neutral-900 animate-pulse rounded-2xl" />
              ))}
            </div>
          ) : filteredReviews.length > 0 ? (
            <>
              <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
                {filteredReviews.map((review, i) => (
                  <ReviewCard key={review.id} review={review} index={i} />
                ))}
              </div>
              
              {hasMore && (
                <div className="mt-12 text-center">
                  <button
                    onClick={loadMore}
                    disabled={loadingMore}
                    className="px-8 py-3 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 rounded-xl font-medium transition-colors disabled:opacity-50"
                  >
                    {loadingMore ? 'Loading...' : 'Load More Reviews'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-20 bg-neutral-900/50 rounded-2xl border border-neutral-800 border-dashed">
              <Star className="w-12 h-12 text-neutral-700 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">No reviews found</h3>
              <p className="text-neutral-400 mb-6">Try adjusting your filters or be the first to review!</p>
            </div>
          )}
        </section>

      </div>
    </div>
  );
}

// ─── Cards ──────────────────────────────────────────────────

function FeaturedReviewCard({ review, index }: { review: any, index: number }) {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="bg-gradient-to-br from-neutral-900 to-neutral-950 border border-yellow-900/30 rounded-2xl p-6 relative overflow-hidden"
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/5 blur-[50px] pointer-events-none" />
      
      <div className="flex justify-between items-start mb-4 relative z-10">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-bold">{review.displayName}</span>
            {review.isVerifiedPurchase && (
              <span className="flex items-center gap-1 text-xs text-green-500 bg-green-500/10 px-2 py-0.5 rounded-full">
                <ShieldCheck className="w-3 h-3" /> Verified
              </span>
            )}
          </div>
          <div className="text-xs text-neutral-500">{formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })}</div>
        </div>
        <div className="flex">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className={`w-4 h-4 ${i < review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-neutral-700'}`} />
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 mb-4 bg-neutral-950/50 p-2 rounded-lg border border-neutral-800/50 w-fit relative z-10">
        {review.menuItemImage && (
          <img src={review.menuItemImage} alt="" className="w-6 h-6 rounded object-cover" />
        )}
        <span className="text-sm text-neutral-300 font-medium">{review.menuItemName}</span>
      </div>

      <p className="text-neutral-300 leading-relaxed mb-4 relative z-10">"{review.reviewText}"</p>

      {review.photoUrl && (
        <img src={review.photoUrl} alt="Review photo" className="w-full h-48 object-cover rounded-xl mb-4 border border-neutral-800 relative z-10" />
      )}

      {review.adminReply && (
        <div className="mt-4 border-l-2 border-primary-500 pl-4 py-2 bg-neutral-900/50 rounded-r-lg relative z-10">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold text-primary-400">🍽️ Restaurant Response:</span>
          </div>
          <p className="text-sm text-neutral-400 italic">"{review.adminReply.text}"</p>
        </div>
      )}
    </motion.div>
  );
}

function ReviewCard({ review, index }: { review: any, index: number }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = review.reviewText?.length > 120;
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: (index % 12) * 0.05 }}
      className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 break-inside-avoid"
    >
      <div className="flex justify-between items-start mb-3">
        <div>
          <div className="font-medium text-sm flex items-center gap-1">
            {review.displayName}
            {review.isVerifiedPurchase && <ShieldCheck className="w-3 h-3 text-green-500" />}
          </div>
          <div className="text-xs text-neutral-500">{formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })}</div>
        </div>
        <div className="flex">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className={`w-3 h-3 ${i < review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-neutral-700'}`} />
          ))}
        </div>
      </div>

      <div className="inline-flex items-center gap-2 mb-3 bg-neutral-950 p-1.5 pr-3 rounded-md border border-neutral-800">
        {review.menuItemImage && (
          <img src={review.menuItemImage} alt="" className="w-5 h-5 rounded object-cover" />
        )}
        <span className="text-xs text-neutral-400 font-medium">{review.menuItemName}</span>
      </div>

      {review.reviewText && (
        <div className="text-neutral-300 text-sm mb-3">
          {expanded ? review.reviewText : review.reviewText.slice(0, 120)}
          {isLong && !expanded && '...'}
          {isLong && (
            <button 
              onClick={() => setExpanded(!expanded)} 
              className="text-primary-500 hover:text-primary-400 ml-1 font-medium"
            >
              {expanded ? 'Show less' : 'Read more'}
            </button>
          )}
        </div>
      )}

      {review.photoUrl && (
        <img src={review.photoUrl} alt="Review photo" className="w-full h-32 object-cover rounded-lg mb-3 border border-neutral-800" />
      )}

      {review.adminReply && (
        <div className="mt-3 text-sm">
          {!expanded ? (
            <button 
              onClick={() => setExpanded(true)}
              className="flex items-center gap-1 text-xs text-neutral-400 hover:text-white transition-colors"
            >
              <MessageCircle className="w-3 h-3" /> Restaurant replied <ChevronDown className="w-3 h-3" />
            </button>
          ) : (
            <div className="border-l-2 border-primary-500 pl-3 py-1 bg-neutral-950/50 rounded-r-md">
              <div className="text-xs font-bold text-primary-400 mb-1">🍽️ Response:</div>
              <p className="text-xs text-neutral-400 italic">"{review.adminReply.text}"</p>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}

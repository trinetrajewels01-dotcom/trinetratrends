import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  Heart,
  Rotate3D,
  Share2,
  Star,
  Trash2,
  ArrowLeft,
  Play,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  addReview,
  deleteReview,
  fetchProductReviews,
  replyToReview,
} from '../firebase/storeService';
import type { Review } from '../types/store';
import { formatDate, formatINR } from '../utils/format';
import { ProductCard } from '../components/ProductCard';
import { resolveAssetUrl, SmartImage } from '../components/SmartImage';

interface ProductDetailPageProps {
  productId: string;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ productId }) => {
  const {
    products,
    navigate,
    addToCart,
    wishlistIds,
    toggleWishlist,
    user,
    profile,
    isAdmin,
    setAuthModalOpen,
    showToast,
    logEvent,
  } = useStore();

  const product = products.find((p) => p.id === productId) || products[0];

  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50, active: false });
  const [viewMode, setViewMode] = useState<'gallery' | '3d' | 'video'>('gallery');
  const [rotateAngle, setRotateAngle] = useState(0);
  const [openAccordion, setOpenAccordion] = useState<string>('material');

  // Reviews state
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    setSelectedVariantIdx(0);
    setActiveImageIdx(0);
    setViewMode('gallery');
    setRotateAngle(0);
    if (product) {
      logEvent({ eventType: 'view_product', selectedProductId: product.id, featureUsed: 'pdp' });
      void fetchProductReviews(product.id).then(setReviews);
    }
  }, [product?.id, logEvent]);

  const recommendations = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.id !== product.id)
      .sort((a, b) => {
        const aScore = (a.category === product.category ? 2 : 0) + (a.collection === product.collection ? 1 : 0);
        const bScore = (b.category === product.category ? 2 : 0) + (b.collection === product.collection ? 1 : 0);
        return bScore - aScore;
      })
      .slice(0, 3);
  }, [product, products]);

  if (!product) return null;

  const variant = product.variants?.[selectedVariantIdx];
  const displayPrice = variant?.price ?? product.price;
  const displayStock = variant?.stock ?? product.stock;
  const displaySku = variant?.sku ?? product.sku;
  const saved = wishlistIds.includes(product.id);

  const handleSelectVariant = (idx: number) => {
    setSelectedVariantIdx(idx);
    const v = product.variants?.[idx];
    if (v?.imageIndex !== undefined && product.images[v.imageIndex]) {
      setActiveImageIdx(v.imageIndex);
    }
  };

  const handleAddToCart = (buyNow = false) => {
    addToCart(
      {
        key: `${product.id}-${variant?.id || 'base'}`,
        productId: product.id,
        title: product.title,
        sku: displaySku,
        price: displayPrice,
        quantity: 1,
        image: product.images[activeImageIdx] || product.images[0],
        variantLabel: variant?.label,
        color: variant?.color,
        size: variant?.size,
      },
      !buyNow,
    );
    if (buyNow) {
      navigate({ name: 'checkout' });
    }
  };

  const handleShare = async () => {
    const shareText = `${product.title} — ${formatINR(displayPrice)} at Trinetra Trends by Falguni Sharma`;
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: product.title, text: shareText, url });
        return;
      } catch {
        // fallback below
      }
    }
    try {
      await navigator.clipboard.writeText(`${shareText} (${url})`);
      showToast('Product link copied to share on WhatsApp or Instagram.');
    } catch {
      showToast('Copy this page link to share with friends.');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (comment.trim().length < 2) return;
    setSubmittingReview(true);
    try {
      await addReview(product.id, rating, comment.trim(), profile?.fullName || user.displayName || 'Customer');
      setComment('');
      setRating(5);
      const next = await fetchProductReviews(product.id);
      setReviews(next);
      showToast('Thank you for sharing your review.');
    } catch {
      showToast('Could not submit review. Please try again.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleAdminReply = async (reviewId: string) => {
    const text = (replyDrafts[reviewId] || '').trim();
    if (!text) return;
    await replyToReview(reviewId, text);
    setReplyDrafts((prev) => ({ ...prev, [reviewId]: '' }));
    const next = await fetchProductReviews(product.id);
    setReviews(next);
    showToast('Reply published.');
  };

  const handleDeleteReview = async (reviewId: string) => {
    await deleteReview(reviewId);
    setReviews((prev) => prev.filter((r) => r.id !== reviewId));
    showToast('Comment removed.');
  };

  const accordions = [
    {
      id: 'material',
      title: 'Material & Craftsmanship',
      body: `${product.material || 'Handcrafted artisan finish'}. Weight: ${product.weight || 'Varies by piece'}. Dimensions: ${product.dimensions || 'Standard heirloom fit'}.`,
    },
    {
      id: 'sizing',
      title: 'Sizing & Custom Fit Chart',
      body: 'Bangles & Choodi: 2.4 (Small · 57.2 mm inner dia), 2.6 (Medium · 60.3 mm), 2.8 (Large · 63.5 mm). Wedding Thalis: 12 inch (compact pooja), 14 inch (ceremonial centerpiece). Custom colours & names available on request.',
    },
    {
      id: 'care',
      title: 'Care Instructions',
      body: product.careInstructions || 'Store separately in airtight muslin or velvet packaging away from direct moisture and perfume.',
    },
    {
      id: 'shipping',
      title: 'Shipping & Return Policy',
      body: 'Ready-to-ship jewellery dispatches in 2–3 business days. Customised wedding thalis and choodi packs require 4–7 business days. Unworn non-customised jewellery is eligible for return within 7 days of delivery.',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-28 md:pb-16">
      <button
        type="button"
        onClick={() => navigate({ name: 'products' })}
        className="inline-flex items-center gap-1.5 text-xs text-[#645D54] hover:text-[#171513] mb-8 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to catalog</span>
      </button>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Interactive Media Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#E5DFD3] pb-3 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('gallery')}
              className={`px-3 py-1.5 cursor-pointer ${viewMode === 'gallery' ? 'bg-[#171513] text-white' : 'text-[#645D54] hover:text-[#171513]'}`}
            >
              Gallery
            </button>
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`px-3 py-1.5 inline-flex items-center gap-1.5 cursor-pointer ${viewMode === '3d' ? 'bg-[#171513] text-white' : 'text-[#645D54] hover:text-[#171513]'}`}
            >
              <Rotate3D className="w-3.5 h-3.5" />
              <span>360° Preview</span>
            </button>
            {product.videoUrl && (
              <button
                type="button"
                onClick={() => setViewMode('video')}
                className={`px-3 py-1.5 inline-flex items-center gap-1.5 cursor-pointer ${viewMode === 'video' ? 'bg-[#171513] text-white' : 'text-[#645D54] hover:text-[#171513]'}`}
              >
                <Play className="w-3.5 h-3.5" />
                <span>Video</span>
              </button>
            )}
          </div>

          {viewMode === 'gallery' && (
            <div
              className="relative aspect-square max-h-[580px] w-full overflow-hidden bg-[#F2EFE9] border border-[#E5DFD3] cursor-zoom-in"
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setZoomOrigin({
                  x: ((e.clientX - rect.left) / rect.width) * 100,
                  y: ((e.clientY - rect.top) / rect.height) * 100,
                  active: true,
                });
              }}
              onMouseLeave={() => setZoomOrigin((prev) => ({ ...prev, active: false }))}
            >
              <img
                src={resolveAssetUrl(product.images[activeImageIdx] || product.images[0])}
                alt={product.imageAlts?.[activeImageIdx] || product.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-150"
                style={{
                  transform: zoomOrigin.active ? 'scale(1.65)' : 'scale(1)',
                  transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                }}
              />
            </div>
          )}

          {viewMode === '3d' && (
            <div className="aspect-[4/3] w-full bg-[#F2EFE9] border border-[#E5DFD3] flex flex-col items-center justify-center p-8 overflow-hidden">
              <div
                className="w-3/4 h-3/4 shadow-2xl border border-[#E5DFD3] bg-white transition-transform duration-200 overflow-hidden"
                style={{ transform: `perspective(1000px) rotateY(${rotateAngle}deg)` }}
              >
                <SmartImage
                  src={product.images[activeImageIdx] || product.images[0]}
                  alt={product.title}
                />
              </div>
              <div className="w-full max-w-sm mt-6 flex items-center gap-3 text-xs text-[#645D54]">
                <span>-45°</span>
                <input
                  type="range"
                  min={-45}
                  max={45}
                  value={rotateAngle}
                  onChange={(e) => setRotateAngle(Number(e.target.value))}
                  aria-label="Rotate product angle"
                  className="flex-1 accent-[#6E1D27]"
                />
                <span>+45°</span>
              </div>
              <p className="text-[11px] text-[#645D54] mt-2">{product.model3dLabel || 'Drag slider to inspect angle & finish'}</p>
            </div>
          )}

          {viewMode === 'video' && product.videoUrl && (
            <div className="aspect-[4/3] w-full bg-[#171513] border border-[#E5DFD3] overflow-hidden">
              <video src={product.videoUrl} controls className="w-full h-full object-contain" />
            </div>
          )}

          {/* Thumbnails */}
          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => {
                    setActiveImageIdx(idx);
                    setViewMode('gallery');
                  }}
                  className={`w-20 h-16 shrink-0 border overflow-hidden cursor-pointer ${
                    idx === activeImageIdx ? 'border-[#6E1D27] ring-1 ring-[#6E1D27]' : 'border-[#E5DFD3]'
                  }`}
                >
                  <SmartImage src={img} alt={`${product.title} view ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#9E7C43] mb-2">
              {product.category} · {product.collection}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#171513] leading-tight mb-3">
              {product.title}
            </h1>

            <div className="flex items-baseline gap-3 tabular-nums mb-2">
              <span className="text-2xl font-semibold text-[#171513]">{formatINR(displayPrice)}</span>
              {product.compareAtPrice && product.compareAtPrice > displayPrice && (
                <span className="text-sm text-[#968E83] line-through">{formatINR(product.compareAtPrice)}</span>
              )}
              <span className="text-xs text-[#645D54]">Inclusive of studio packaging</span>
            </div>

            <p className="text-xs text-[#645D54] tabular-nums">
              SKU: {displaySku} · {displayStock > 0 ? `${displayStock} in stock` : 'Currently sold out'}
            </p>
          </div>

          <p className="text-sm text-[#645D54] leading-relaxed border-t border-[#E5DFD3] pt-5">
            {product.description}
          </p>

          {/* Variant Swatches */}
          {product.variants && product.variants.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#171513]">
                Option: <span className="font-normal text-[#645D54]">{variant?.label}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v, idx) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => handleSelectVariant(idx)}
                    className={`px-3.5 py-2 text-xs border flex items-center gap-2 transition-colors cursor-pointer ${
                      idx === selectedVariantIdx
                        ? 'border-[#6E1D27] bg-[#6E1D27]/5 text-[#171513] font-medium'
                        : 'border-[#E5DFD3] bg-white text-[#645D54] hover:border-[#171513]'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                      style={{ backgroundColor: v.colorHex || '#C8B288' }}
                    />
                    <span>{v.size} · {v.color}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-3 pt-2">
            <div className="flex gap-3">
              <button
                type="button"
                disabled={displayStock <= 0}
                onClick={() => handleAddToCart(false)}
                className="flex-1 py-3.5 bg-[#171513] text-[#FAF9F6] text-sm font-medium hover:bg-[#6E1D27] transition-colors disabled:bg-[#968E83] cursor-pointer"
              >
                {displayStock > 0 ? 'Add to Bag' : 'Out of Stock'}
              </button>
              <button
                type="button"
                onClick={() => void toggleWishlist(product.id)}
                aria-label="Save to wishlist"
                className="w-12 border border-[#E5DFD3] bg-white flex items-center justify-center text-[#171513] hover:border-[#6E1D27] cursor-pointer"
              >
                <Heart className="w-4 h-4" fill={saved ? '#6E1D27' : 'none'} stroke={saved ? '#6E1D27' : 'currentColor'} />
              </button>
              <button
                type="button"
                onClick={() => void handleShare()}
                aria-label="Share product"
                className="w-12 border border-[#E5DFD3] bg-white flex items-center justify-center text-[#171513] hover:border-[#6E1D27] cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={displayStock <= 0}
              onClick={() => handleAddToCart(true)}
              className="w-full py-3.5 bg-[#6E1D27] text-[#FAF9F6] text-sm font-medium hover:bg-[#58161E] transition-colors disabled:bg-[#968E83] cursor-pointer"
            >
              Buy It Now
            </button>
          </div>

          {/* Collapsible Accordions */}
          <div className="border-t border-[#E5DFD3] divide-y divide-[#E5DFD3]">
            {accordions.map((acc) => {
              const open = openAccordion === acc.id;
              return (
                <div key={acc.id}>
                  <button
                    type="button"
                    onClick={() => setOpenAccordion(open ? '' : acc.id)}
                    className="w-full py-4 flex items-center justify-between text-left text-sm font-medium text-[#171513] cursor-pointer"
                  >
                    <span>{acc.title}</span>
                    <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
                  </button>
                  {open && (
                    <p className="pb-4 text-xs text-[#645D54] leading-relaxed">{acc.body}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Customer Reviews & Admin Replies */}
      <section className="mt-20 pt-14 border-t border-[#E5DFD3] grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5">
          <h2 className="font-display text-3xl text-[#171513] mb-2">Customer Reviews</h2>
          <p className="text-sm text-[#645D54] mb-6">
            Share your experience with craftsmanship, packaging, and ceremonial styling.
          </p>

          <form onSubmit={handleSubmitReview} className="space-y-4 bg-white border border-[#E5DFD3] p-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#645D54] mb-2">Rating</p>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    aria-label={`${n} stars`}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className="w-5 h-5"
                      fill={n <= rating ? '#9E7C43' : 'none'}
                      stroke={n <= rating ? '#9E7C43' : '#C8BFA9'}
                    />
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write your comment about this piece..."
              className="w-full px-3 py-2 text-sm border border-[#E5DFD3] bg-[#FAF9F6] text-[#171513] focus:outline-none focus:border-[#6E1D27]"
            />

            <button
              type="submit"
              disabled={submittingReview}
              className="w-full py-2.5 bg-[#171513] text-[#FAF9F6] text-xs font-medium hover:bg-[#6E1D27] transition-colors cursor-pointer"
            >
              {user ? (submittingReview ? 'Posting...' : 'Post Review') : 'Sign in to Post Review'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-6">
          {reviews.length === 0 ? (
            <div className="border border-[#E5DFD3] bg-[#F2EFE9]/50 p-10 text-center text-sm text-[#645D54]">
              No reviews yet for this piece. Be the first to share your thoughts.
            </div>
          ) : (
            <div className="divide-y divide-[#E5DFD3] border-t border-b border-[#E5DFD3]">
              {reviews.map((rev) => (
                <article key={rev.id} className="py-5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-medium text-[#171513]">{rev.userName}</span>
                      <span className="mx-2 text-[#C8BFA9]">·</span>
                      <span className="text-xs text-[#645D54]">{formatDate(rev.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className="w-3.5 h-3.5"
                            fill={n <= rev.rating ? '#9E7C43' : 'none'}
                            stroke={n <= rev.rating ? '#9E7C43' : '#C8BFA9'}
                          />
                        ))}
                      </div>
                      {(isAdmin || (user && rev.userId === user.uid)) && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteReview(rev.id)}
                          aria-label="Delete comment"
                          className="text-[#968E83] hover:text-[#6E1D27] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-[#171513] leading-relaxed">{rev.comment}</p>

                  {rev.adminReply && (
                    <div className="mt-2 ml-4 p-3 bg-[#F2EFE9] border border-[#E5DFD3] text-xs">
                      <p className="font-semibold text-[#6E1D27] mb-1">Response from Trinetra Trends</p>
                      <p className="text-[#171513] leading-relaxed">{rev.adminReply}</p>
                    </div>
                  )}

                  {isAdmin && (
                    <div className="pt-2 flex gap-2">
                      <input
                        type="text"
                        value={replyDrafts[rev.id] || ''}
                        onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))}
                        placeholder={rev.adminReply ? 'Update admin reply...' : 'Reply as Falguni Sharma...'}
                        className="flex-1 px-3 py-1.5 text-xs border border-[#E5DFD3] bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => void handleAdminReply(rev.id)}
                        className="px-3 py-1.5 text-xs bg-[#6E1D27] text-white hover:bg-[#58161E] cursor-pointer"
                      >
                        Reply
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* You May Also Like */}
      {recommendations.length > 0 && (
        <section className="mt-20 pt-14 border-t border-[#E5DFD3]">
          <h2 className="font-display text-3xl text-[#171513] mb-8">You May Also Like</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {recommendations.map((rec) => (
              <ProductCard key={rec.id} product={rec} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Buy Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-20 bg-[#FAF9F6] border-t border-[#E5DFD3] px-4 py-3 flex items-center justify-between gap-3">
        <div className="tabular-nums">
          <p className="text-[11px] text-[#645D54] truncate max-w-[140px]">{product.title}</p>
          <p className="text-sm font-semibold text-[#171513]">{formatINR(displayPrice)}</p>
        </div>
        <button
          type="button"
          disabled={displayStock <= 0}
          onClick={() => handleAddToCart(true)}
          className="px-5 py-2.5 bg-[#6E1D27] text-white text-xs font-medium cursor-pointer"
        >
          Buy Now
        </button>
      </div>
    </div>
  );
};

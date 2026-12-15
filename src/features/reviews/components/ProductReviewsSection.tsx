'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Edit2,
  Flag,
  MessageSquare,
  ShieldCheck,
  Star,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { reviewApi } from '../services/reviewApi';
import { getApiErrorMessage } from '@/lib/api-client';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { normalizeUserRole } from '@/lib/data-normalizers';
import type {
  PaginatedProductReviews,
  ProductReview,
  ProductReviewEligibility,
  ProductReviewSortBy,
} from '../types/review.types';
import { StarRatingDisplay } from './StarRating';
import { ProductReviewModal } from './ProductReviewModal';
import { ReportReviewModal } from './ReportReviewModal';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';

interface ProductReviewsSectionProps {
  productId: string;
  productName?: string;
  onSummaryUpdated?: (summary: { averageRating: number; reviewCount: number }) => void;
}

export const ProductReviewsSection: React.FC<ProductReviewsSectionProps> = ({
  productId,
  productName,
  onSummaryUpdated,
}) => {
  const { user, openAuthModal } = useAuthStore();
  const userRole = user ? normalizeUserRole(user.role) : null;
  const isShopkeeper = userRole === 'shopkeeper';

  const [data, setData] = useState<PaginatedProductReviews | null>(null);
  const [loading, setLoading] = useState(true);
  const [eligibility, setEligibility] = useState<ProductReviewEligibility | null>(null);

  const [ratingFilter, setRatingFilter] = useState<number | undefined>(undefined);
  const [withPhotosOnly, setWithPhotosOnly] = useState(false);
  const [sortBy, setSortBy] = useState<ProductReviewSortBy>('newest');
  const [page, setPage] = useState(1);

  const [isWriteModalOpen, setIsWriteModalOpen] = useState(false);
  const [editingReview, setEditingReview] = useState<ProductReview | null>(null);
  const [reportingReviewId, setReportingReviewId] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [votingId, setVotingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const onSummaryUpdatedRef = useRef(onSummaryUpdated);
  onSummaryUpdatedRef.current = onSummaryUpdated;

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await reviewApi.getProductReviews(productId, {
        rating: ratingFilter,
        withPhotos: withPhotosOnly || undefined,
        sortBy,
        page,
        limit: 8,
      });
      setData(res);
      onSummaryUpdatedRef.current?.({
        averageRating: res.summary.averageRating,
        reviewCount: res.summary.reviewCount,
      });
    } catch {
      // Fail gracefully
    } finally {
      setLoading(false);
    }
  }, [productId, ratingFilter, withPhotosOnly, sortBy, page]);

  const userId = user?.id;
  const loadEligibility = useCallback(async () => {
    if (!userId || isShopkeeper) {
      setEligibility(null);
      return;
    }
    try {
      const res = await reviewApi.checkProductEligibility(productId);
      setEligibility(res);
    } catch {
      setEligibility(null);
    }
  }, [productId, userId, isShopkeeper]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  useEffect(() => {
    void loadEligibility();
  }, [loadEligibility]);

  const handleToggleHelpful = async (review: ProductReview) => {
    if (!user) {
      openAuthModal();
      return;
    }
    if (review.userId === user.id) {
      toast.info('You cannot mark your own review as helpful.');
      return;
    }
    setVotingId(review.id);
    try {
      const res = await reviewApi.toggleHelpfulVote(review.id);
      setData((prev) =>
        prev
          ? {
              ...prev,
              reviews: prev.reviews.map((r) =>
                r.id === review.id
                  ? { ...r, helpfulCount: res.helpfulCount, userHasVotedHelpful: res.userVoted }
                  : r,
              ),
            }
          : prev,
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update helpful vote.'));
    } finally {
      setVotingId(null);
    }
  };

  const handleDeleteOwnReview = async (review: ProductReview) => {
    if (!window.confirm('Delete your review permanently?')) return;
    setDeletingId(review.id);
    try {
      await reviewApi.deleteProductReview(review.id);
      toast.success('Review deleted.');
      await Promise.all([loadReviews(), loadEligibility()]);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete review.'));
    } finally {
      setDeletingId(null);
    }
  };

  const summary = data?.summary;
  const reviews = data?.reviews || [];
  const totalPages = data?.pagination?.totalPages || 0;

  return (
    <section
      id="customer-reviews"
      className="mt-8 bg-white rounded-xl border border-slate-200 shadow-xs p-5 sm:p-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
            Customer Reviews & Ratings
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Verified purchase feedback from Deeda-Mart shoppers
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {!user ? (
            <Button size="sm" variant="outline" onClick={openAuthModal}>
              Sign in to Review
            </Button>
          ) : isShopkeeper ? null : eligibility?.canReview ? (
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                setEditingReview(null);
                setIsWriteModalOpen(true);
              }}
            >
              Write a Verified Review
            </Button>
          ) : eligibility && eligibility.existingReviews.length > 0 ? (
            <Button
              size="sm"
              variant="outline"
              icon={<Edit2 size={13} />}
              onClick={() => {
                setEditingReview(eligibility.existingReviews[0]);
                setIsWriteModalOpen(true);
              }}
            >
              Edit Your Review
            </Button>
          ) : (
            <span className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg">
              Purchase & receive this item to leave a verified review
            </span>
          )}
        </div>
      </div>

      {/* Rating Summary + Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 py-6 border-b border-slate-100">
        <div className="lg:col-span-4 flex flex-col justify-center items-start sm:items-center lg:items-start">
          <div className="flex items-baseline gap-2.5">
            <span className="text-4xl font-black text-slate-900">
              {summary ? summary.averageRating.toFixed(1) : '0.0'}
            </span>
            <span className="text-sm font-medium text-slate-400">out of 5</span>
          </div>
          <div className="mt-2">
            <StarRatingDisplay rating={summary?.averageRating || 0} size={18} />
          </div>
          <p className="text-xs text-slate-500 mt-2">
            {summary?.reviewCount || 0}{' '}
            {(summary?.reviewCount || 0) === 1 ? 'verified rating' : 'verified ratings'}
          </p>
        </div>

        <div className="lg:col-span-8 space-y-2">
          {[5, 4, 3, 2, 1].map((star) => {
            const count =
              summary?.breakdown[String(star) as '1' | '2' | '3' | '4' | '5'] || 0;
            const total = summary?.reviewCount || 0;
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            const isSelected = ratingFilter === star;

            return (
              <button
                key={star}
                type="button"
                onClick={() => {
                  setRatingFilter(isSelected ? undefined : star);
                  setPage(1);
                }}
                className={`w-full flex items-center gap-3 text-xs py-1 px-2 rounded-md transition-colors cursor-pointer ${
                  isSelected ? 'bg-indigo-50 ring-1 ring-indigo-200' : 'hover:bg-slate-50'
                }`}
              >
                <span className="w-12 text-left font-semibold text-slate-700 inline-flex items-center gap-1">
                  {star} <Star size={11} className="text-amber-400" fill="currentColor" />
                </span>
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-full transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-14 text-right text-slate-500 font-medium">
                  {pct}% ({count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter & Sort Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-4 border-b border-slate-100">
        <div className="flex items-center gap-2 flex-wrap">
          {ratingFilter && (
            <button
              type="button"
              onClick={() => {
                setRatingFilter(undefined);
                setPage(1);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 cursor-pointer"
            >
              <span>{ratingFilter} Star Only</span>
              <X size={12} />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setWithPhotosOnly((prev) => !prev);
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              withPhotosOnly
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Camera size={13} />
            <span>With Photos</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="review-sort" className="text-xs font-semibold text-slate-500">
            Sort:
          </label>
          <select
            id="review-sort"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as ProductReviewSortBy);
              setPage(1);
            }}
            className="h-8 px-2.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none focus:border-indigo-500 cursor-pointer"
          >
            <option value="newest">Most Recent</option>
            <option value="most_helpful">Most Helpful</option>
            <option value="highest_rating">Highest Rated</option>
            <option value="lowest_rating">Lowest Rated</option>
          </select>
        </div>
      </div>

      {/* Reviews List */}
      <div className="divide-y divide-slate-100">
        {loading ? (
          <div className="py-10 text-center text-xs text-slate-500">Loading reviews...</div>
        ) : reviews.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <MessageSquare size={28} className="mx-auto text-slate-300" />
            <p className="text-sm font-semibold text-slate-700">No reviews match your selection</p>
            <p className="text-xs text-slate-500">
              {ratingFilter || withPhotosOnly
                ? 'Try clearing filters to view all verified product reviews.'
                : 'Be the first verified buyer to share feedback on this product.'}
            </p>
          </div>
        ) : (
          reviews.map((review) => {
            const isAuthor = Boolean(user && user.id === review.userId && !isShopkeeper);
            const authorInitial = (review.authorName.charAt(0) || 'C').toUpperCase();

            return (
              <article key={review.id} className="py-5 space-y-3">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2.5">
                    {review.authorAvatarUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={review.authorAvatarUrl}
                        alt={review.authorName}
                        className="w-8 h-8 rounded-full object-cover border border-slate-200"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center">
                        {authorInitial}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-slate-900">
                          {review.authorName}
                        </span>
                        {review.isVerifiedPurchase && (
                          <Badge variant="success" size="sm">
                            <ShieldCheck size={11} className="mr-0.5" />
                            Verified Purchase
                          </Badge>
                        )}
                        {review.isEdited && (
                          <span className="text-[10px] font-medium text-slate-400">
                            (Edited)
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {new Date(review.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <StarRatingDisplay rating={review.rating} size={14} />
                  </div>
                </div>

                {review.title && (
                  <h4 className="text-sm font-bold text-slate-900">{review.title}</h4>
                )}

                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {review.comment}
                </p>

                {review.images && review.images.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {review.images.map((img) => (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setLightboxImage(img.imageUrl)}
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg border border-slate-200 overflow-hidden bg-slate-50 hover:ring-2 hover:ring-indigo-400 transition-all cursor-pointer"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.imageUrl}
                          alt="Customer review photo"
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      </button>
                    ))}
                  </div>
                )}

                {/* Action Bar (Helpful Vote, Report, Author Edit/Delete — NO Reply Option) */}
                <div className="flex items-center justify-between gap-3 pt-1 flex-wrap">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={votingId === review.id}
                      onClick={() => void handleToggleHelpful(review)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                        review.userHasVotedHelpful
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <ThumbsUp size={12} />
                      <span>Helpful ({review.helpfulCount})</span>
                    </button>

                    {(!user || user.id !== review.userId) && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!user) {
                            openAuthModal();
                            return;
                          }
                          setReportingReviewId(review.id);
                        }}
                        className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                      >
                        <Flag size={12} />
                        <span>Report</span>
                      </button>
                    )}
                  </div>

                  {isAuthor && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingReview(review);
                          setIsWriteModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer"
                      >
                        <Edit2 size={12} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === review.id}
                        onClick={() => void handleDeleteOwnReview(review)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 size={12} />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-5 border-t border-slate-100">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <span className="text-xs text-slate-600 font-medium px-2">
            Page {page} of {totalPages}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}

      {/* Write / Edit Modal */}
      <ProductReviewModal
        isOpen={isWriteModalOpen}
        productId={productId}
        productName={productName}
        eligibleItems={eligibility?.eligibleItems || []}
        editingReview={editingReview}
        onClose={() => {
          setIsWriteModalOpen(false);
          setEditingReview(null);
        }}
        onSaved={() => {
          void loadReviews();
          void loadEligibility();
        }}
      />

      {/* Report Modal */}
      <ReportReviewModal
        isOpen={Boolean(reportingReviewId)}
        reviewType="product"
        reviewId={reportingReviewId}
        onClose={() => setReportingReviewId(null)}
        onReported={() => void loadReviews()}
      />

      {/* Image Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          >
            <X size={20} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxImage}
            alt="Full size review photo"
            className="max-w-full max-h-[85vh] rounded-lg object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
};

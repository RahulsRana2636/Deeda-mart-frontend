'use client';

import React, { useEffect, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { toast } from 'react-toastify';
import { reviewApi } from '../services/reviewApi';
import { getApiErrorMessage } from '@/lib/api-client';
import type {
  ProductReview,
  ProductReviewEligibilityItem,
  ReviewImageUploadPayload,
} from '../types/review.types';
import { StarRatingInput } from './StarRating';
import { MultiReviewImageUploader } from './MultiReviewImageUploader';
import Button from '@/components/ui/Button';

interface ProductReviewModalProps {
  isOpen: boolean;
  productId: string;
  productName?: string;
  eligibleItems?: ProductReviewEligibilityItem[];
  defaultOrderItemId?: string;
  editingReview?: ProductReview | null;
  onClose: () => void;
  onSaved: (review: ProductReview) => void;
}

const EMPTY_ELIGIBLE_ITEMS: ProductReviewEligibilityItem[] = [];

export const ProductReviewModal: React.FC<ProductReviewModalProps> = ({
  isOpen,
  productId,
  productName,
  eligibleItems = EMPTY_ELIGIBLE_ITEMS,
  defaultOrderItemId,
  editingReview,
  onClose,
  onSaved,
}) => {
  const isEditing = Boolean(editingReview);
  const firstEligibleOrderItemId = eligibleItems[0]?.orderItemId || '';
  const editingReviewId = editingReview?.id || '';

  const [selectedOrderItemId, setSelectedOrderItemId] = useState<string>('');
  const [rating, setRating] = useState<number>(5);
  const [title, setTitle] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [keepImageIds, setKeepImageIds] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<ReviewImageUploadPayload[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingReview) {
      setRating(editingReview.rating);
      setTitle(editingReview.title || '');
      setComment(editingReview.comment);
      setKeepImageIds((editingReview.images || []).map((img) => img.id));
      setNewImages([]);
    } else {
      setSelectedOrderItemId(defaultOrderItemId || firstEligibleOrderItemId || '');
      setRating(5);
      setTitle('');
      setComment('');
      setKeepImageIds([]);
      setNewImages([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editingReviewId, defaultOrderItemId, firstEligibleOrderItemId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (comment.trim().length < 5) {
      toast.error('Please write at least 5 characters for your review.');
      return;
    }

    setSubmitting(true);
    try {
      let saved: ProductReview;
      if (isEditing && editingReview) {
        saved = await reviewApi.updateProductReview(editingReview.id, {
          rating,
          title: title.trim() || null,
          comment: comment.trim(),
          keepImageIds,
          newImages,
        });
        toast.success('Your review has been updated.');
      } else {
        const orderItemId = selectedOrderItemId || defaultOrderItemId;
        if (!orderItemId) {
          toast.error('Please select a verified delivered order item.');
          setSubmitting(false);
          return;
        }
        saved = await reviewApi.createProductReview({
          productId,
          orderItemId,
          rating,
          title: title.trim() || null,
          comment: comment.trim(),
          images: newImages,
        });
        toast.success('Thank you! Your verified purchase review is live.');
      }
      onSaved(saved);
      onClose();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save product review.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {isEditing ? 'Edit Product Review' : 'Write a Verified Product Review'}
            </h3>
            {productName && (
              <p className="text-xs text-slate-500 truncate max-w-sm mt-0.5">{productName}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
            <ShieldCheck size={13} />
            <span>Verified Purchase</span>
          </div>

          {!isEditing && eligibleItems.length > 1 && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Select Purchased Order
              </label>
              <select
                value={selectedOrderItemId}
                onChange={(e) => setSelectedOrderItemId(e.target.value)}
                className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 outline-none"
              >
                {eligibleItems.map((item) => (
                  <option key={item.orderItemId} value={item.orderItemId}>
                    Order #{item.orderNumber}
                    {item.deliveredAt
                      ? ` — Delivered ${new Date(item.deliveredAt).toLocaleDateString('en-IN')}`
                      : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <StarRatingInput label="Overall Rating" value={rating} onChange={setRating} required />

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Review Headline (Optional)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder="Summarize your experience in a few words..."
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Your Review <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              required
              minLength={5}
              maxLength={2000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share what you liked or disliked about quality, fit, and performance..."
              className="w-full p-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 outline-none resize-y"
            />
          </div>

          <MultiReviewImageUploader
            existingImages={editingReview?.images || []}
            keepImageIds={keepImageIds}
            onKeepImageIdsChange={setKeepImageIds}
            newImages={newImages}
            onNewImagesChange={setNewImages}
          />

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={submitting}>
              {isEditing ? 'Save Changes' : 'Submit Review'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

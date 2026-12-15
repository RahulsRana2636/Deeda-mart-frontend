'use client';

import React, { useEffect, useState } from 'react';
import { Store, X } from 'lucide-react';
import { toast } from 'react-toastify';
import { reviewApi } from '../services/reviewApi';
import { getApiErrorMessage } from '@/lib/api-client';
import type { ShopReview } from '../types/review.types';
import { StarRatingInput } from './StarRating';
import Button from '@/components/ui/Button';

interface ShopReviewModalProps {
  isOpen: boolean;
  sellerOrderId: string | null;
  shopName?: string;
  editingReview?: ShopReview | null;
  onClose: () => void;
  onSaved: (review: ShopReview) => void;
}

export const ShopReviewModal: React.FC<ShopReviewModalProps> = ({
  isOpen,
  sellerOrderId,
  shopName,
  editingReview,
  onClose,
  onSaved,
}) => {
  const isEditing = Boolean(editingReview);
  const editingReviewId = editingReview?.id || '';

  const [shopRating, setShopRating] = useState(5);
  const [deliveryRating, setDeliveryRating] = useState(5);
  const [serviceRating, setServiceRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingReview) {
      setShopRating(editingReview.shopRating);
      setDeliveryRating(editingReview.deliveryRating);
      setServiceRating(editingReview.serviceRating);
      setFeedback(editingReview.feedback);
    } else {
      setShopRating(5);
      setDeliveryRating(5);
      setServiceRating(5);
      setFeedback('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editingReviewId, sellerOrderId]);

  if (!isOpen || (!sellerOrderId && !editingReview)) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (feedback.trim().length < 5) {
      toast.error('Please write at least 5 characters of shop feedback.');
      return;
    }

    setSubmitting(true);
    try {
      let saved: ShopReview;
      if (isEditing && editingReview) {
        saved = await reviewApi.updateShopReview(editingReview.id, {
          shopRating,
          deliveryRating,
          serviceRating,
          feedback: feedback.trim(),
        });
        toast.success('Shop review updated.');
      } else {
        saved = await reviewApi.createShopReview({
          sellerOrderId: sellerOrderId!,
          shopRating,
          deliveryRating,
          serviceRating,
          feedback: feedback.trim(),
        });
        toast.success('Thank you for rating this shop!');
      }
      onSaved(saved);
      onClose();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to submit shop review.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Store size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {isEditing ? 'Edit Shop & Delivery Review' : 'Rate Shop & Delivery Experience'}
              </h3>
              {(shopName || editingReview?.shopName) && (
                <p className="text-xs text-slate-500">{shopName || editingReview?.shopName}</p>
              )}
            </div>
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
          <StarRatingInput
            label="Overall Shop Rating"
            value={shopRating}
            onChange={setShopRating}
            required
          />
          <StarRatingInput
            label="Delivery Experience (Speed & Packaging)"
            value={deliveryRating}
            onChange={setDeliveryRating}
            required
          />
          <StarRatingInput
            label="Seller Service Rating"
            value={serviceRating}
            onChange={setServiceRating}
            required
          />

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Shop Feedback <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              required
              minLength={5}
              maxLength={2000}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="How was the packaging, delivery timeliness, and seller service?"
              className="w-full p-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 outline-none resize-y"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={submitting}>
              {isEditing ? 'Save Changes' : 'Submit Shop Review'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

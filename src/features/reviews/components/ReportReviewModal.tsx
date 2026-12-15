'use client';

import React, { useState } from 'react';
import { Flag, X } from 'lucide-react';
import { toast } from 'react-toastify';
import { reviewApi } from '../services/reviewApi';
import { getApiErrorMessage } from '@/lib/api-client';
import type { ReviewReportReason, ReviewTargetType } from '../types/review.types';
import Button from '@/components/ui/Button';

interface ReportReviewModalProps {
  isOpen: boolean;
  reviewType: ReviewTargetType;
  reviewId: string | null;
  onClose: () => void;
  onReported?: () => void;
}

const REPORT_REASONS: Array<{ value: ReviewReportReason; label: string }> = [
  { value: 'spam', label: 'Spam or promotional content' },
  { value: 'abusive', label: 'Abusive, hateful, or offensive language' },
  { value: 'fake_review', label: 'Fake or misleading review' },
  { value: 'irrelevant', label: 'Off-topic / not about this product or shop' },
  { value: 'inappropriate_image', label: 'Inappropriate attached image' },
  { value: 'other', label: 'Other policy violation' },
];

export const ReportReviewModal: React.FC<ReportReviewModalProps> = ({
  isOpen,
  reviewType,
  reviewId,
  onClose,
  onReported,
}) => {
  const [reason, setReason] = useState<ReviewReportReason>('spam');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !reviewId) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await reviewApi.reportReview(reviewType, reviewId, {
        reason,
        details: details.trim() || undefined,
      });
      toast.success('Review reported. Our moderation team will inspect it.');
      setDetails('');
      onReported?.();
      onClose();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to report review.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
            <Flag size={16} className="text-rose-600" />
            <span>Report {reviewType === 'product' ? 'Product' : 'Shop'} Review</span>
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
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Reason for reporting <span className="text-rose-500">*</span>
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as ReviewReportReason)}
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 outline-none"
            >
              {REPORT_REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Additional Details (Optional)
            </label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              maxLength={500}
              placeholder="Explain why this review violates marketplace guidelines..."
              className="w-full p-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 outline-none resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" size="sm" loading={submitting}>
              Submit Report
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

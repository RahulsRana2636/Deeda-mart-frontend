'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Edit2,
  EyeOff,
  Flag,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { reviewApi } from '../services/reviewApi';
import { getApiErrorMessage } from '@/lib/api-client';
import type {
  AdminReviewQueue,
  ModerationStatus,
  ProductReview,
  ReviewTargetType,
  ShopReview,
} from '../types/review.types';
import { StarRatingDisplay } from './StarRating';
import PageHeader from '@/components/ui/PageHeader';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';

const statusBadgeVariant = (status: ModerationStatus): 'success' | 'warning' | 'danger' | 'neutral' => {
  switch (status) {
    case 'published':
      return 'success';
    case 'flagged':
      return 'warning';
    case 'hidden':
    case 'rejected':
      return 'danger';
    default:
      return 'neutral';
  }
};

export const AdminReviewsModerationView: React.FC = () => {
  const [queue, setQueue] = useState<AdminReviewQueue | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'reports' | 'products' | 'shops'>('reports');
  const [statusFilter, setStatusFilter] = useState<ModerationStatus | 'all'>('all');
  const [reportedOnly, setReportedOnly] = useState(false);
  const [search, setSearch] = useState('');

  const [editingTarget, setEditingTarget] = useState<{
    type: ReviewTargetType;
    review: ProductReview | ShopReview;
  } | null>(null);
  const [editText, setEditText] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editStatus, setEditStatus] = useState<ModerationStatus>('published');
  const [editReason, setEditReason] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const res = await reviewApi.getAdminQueue({
        moderationStatus: statusFilter,
        reportedOnly,
        search: search.trim() || undefined,
      });
      setQueue(res);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load review moderation queue.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, reportedOnly, search]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const handleModerate = async (
    type: ReviewTargetType,
    reviewId: string,
    action: 'approve' | 'hide' | 'reject' | 'delete',
  ) => {
    let reason: string | undefined;
    if (action === 'hide' || action === 'reject' || action === 'delete') {
      const promptText = window.prompt(`Optional moderation reason for "${action}":`) ?? undefined;
      reason = promptText;
    }
    try {
      await reviewApi.adminModerateReview(type, reviewId, { action, reason });
      toast.success(`Review ${action === 'delete' ? 'deleted' : `marked as ${action}`}.`);
      await loadQueue();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Moderation action failed.'));
    }
  };

  const handleResolveReport = async (
    reportId: string,
    status: 'reviewed_action_taken' | 'dismissed',
  ) => {
    try {
      await reviewApi.adminResolveReport(reportId, {
        status,
        resolutionNotes:
          status === 'dismissed' ? 'Dismissed by administrator' : 'Action taken by administrator',
      });
      toast.success('Report updated.');
      await loadQueue();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to resolve report.'));
    }
  };

  const openAdminEdit = (type: ReviewTargetType, review: ProductReview | ShopReview) => {
    setEditingTarget({ type, review });
    if (type === 'product') {
      const pr = review as ProductReview;
      setEditTitle(pr.title || '');
      setEditText(pr.comment);
    } else {
      const sr = review as ShopReview;
      setEditTitle('');
      setEditText(sr.feedback);
    }
    setEditStatus(review.moderationStatus);
    setEditReason(review.moderationReason || '');
  };

  const handleSaveAdminEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTarget) return;
    setSavingEdit(true);
    try {
      if (editingTarget.type === 'product') {
        await reviewApi.adminUpdateReview('product', editingTarget.review.id, {
          title: editTitle.trim() || null,
          comment: editText.trim(),
          moderationStatus: editStatus,
          moderationReason: editReason.trim() || null,
        });
      } else {
        await reviewApi.adminUpdateReview('shop', editingTarget.review.id, {
          feedback: editText.trim(),
          moderationStatus: editStatus,
          moderationReason: editReason.trim() || null,
        });
      }
      toast.success('Review updated by administrator.');
      setEditingTarget(null);
      await loadQueue();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update review.'));
    } finally {
      setSavingEdit(false);
    }
  };

  const pendingReports = (queue?.reports || []).filter((r) => r.status === 'pending');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Review Moderation & Quality Control"
        description="Inspect reported reviews, update moderation status, edit policy-violating text, or delete reviews."
        breadcrumbs={[
          { label: 'Admin', href: '/admin' },
          { label: 'Review Moderation' },
        ]}
      />

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              activeTab === 'reports'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Reports ({pendingReports.length} pending)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              activeTab === 'products'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Product Reviews ({queue?.productReviews.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('shops')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              activeTab === 'shops'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Shop Reviews ({queue?.shopReviews.length || 0})
          </button>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search review text or author..."
              className="h-8 pl-8 pr-3 text-xs bg-slate-50 border border-slate-200 rounded-md outline-none focus:border-indigo-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ModerationStatus | 'all')}
            className="h-8 px-2.5 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-700 outline-none cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="flagged">Flagged</option>
            <option value="published">Published</option>
            <option value="hidden">Hidden</option>
            <option value="rejected">Rejected</option>
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={reportedOnly}
              onChange={(e) => setReportedOnly(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
            />
            <span>Reported only</span>
          </label>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
          Loading moderation queue...
        </div>
      ) : activeTab === 'reports' ? (
        <div className="space-y-3">
          {!queue || queue.reports.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              No review reports found.
            </div>
          ) : (
            queue.reports.map((rep) => {
              const targetId =
                rep.reviewType === 'product' ? rep.productReviewId : rep.shopReviewId;

              return (
                <div
                  key={rep.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          variant={
                            rep.status === 'pending'
                              ? 'warning'
                              : rep.status === 'reviewed_action_taken'
                                ? 'success'
                                : 'neutral'
                          }
                          size="sm"
                        >
                          {rep.status}
                        </Badge>
                        <span className="text-xs font-bold text-slate-900 capitalize">
                          {rep.reviewType} review • {rep.reason.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Reported by {rep.reporterName} ({rep.reporterRole}) on{' '}
                        {new Date(rep.createdAt).toLocaleDateString('en-IN')}
                      </p>
                      {rep.details && (
                        <p className="text-xs text-slate-700 bg-slate-50 px-3 py-2 rounded-md border border-slate-100">
                          {rep.details}
                        </p>
                      )}
                    </div>

                    {rep.status === 'pending' && (
                      <div className="flex items-center gap-2 flex-wrap">
                        {targetId && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              icon={<EyeOff size={12} />}
                              onClick={() => void handleModerate(rep.reviewType, targetId, 'hide')}
                            >
                              Hide Review
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              icon={<Trash2 size={12} />}
                              onClick={() => void handleModerate(rep.reviewType, targetId, 'delete')}
                            >
                              Delete Review
                            </Button>
                          </>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleResolveReport(rep.id, 'dismissed')}
                        >
                          Dismiss
                        </Button>
                      </div>
                    )}
                  </div>

                  {rep.reviewPreview && (
                    <div className="p-3 rounded-lg bg-amber-50/50 border border-amber-200/80 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">
                          {rep.reviewPreview.targetName} — by {rep.reviewPreview.authorName} (
                          {rep.reviewPreview.rating}★)
                        </span>
                        <Badge variant={statusBadgeVariant(rep.reviewPreview.moderationStatus)} size="sm">
                          {rep.reviewPreview.moderationStatus}
                        </Badge>
                      </div>
                      <p className="text-slate-600">{rep.reviewPreview.text}</p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : activeTab === 'products' ? (
        <div className="space-y-3">
          {!queue || queue.productReviews.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              No product reviews match your filters.
            </div>
          ) : (
            queue.productReviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-white rounded-xl border border-slate-200 p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900">
                        {rev.productName || rev.productId}
                      </span>
                      <Badge variant={statusBadgeVariant(rev.moderationStatus)} size="sm">
                        {rev.moderationStatus}
                      </Badge>
                      {rev.reportCount > 0 && (
                        <Badge variant="danger" size="sm">
                          <Flag size={10} className="mr-1" />
                          {rev.reportCount} report{rev.reportCount > 1 ? 's' : ''}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <StarRatingDisplay rating={rev.rating} size={13} />
                      <span className="text-xs text-slate-600">by {rev.authorName}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<CheckCircle2 size={12} />}
                      onClick={() => void handleModerate('product', rev.id, 'approve')}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<EyeOff size={12} />}
                      onClick={() => void handleModerate('product', rev.id, 'hide')}
                    >
                      Hide
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<XCircle size={12} />}
                      onClick={() => void handleModerate('product', rev.id, 'reject')}
                    >
                      Reject
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<Edit2 size={12} />}
                      onClick={() => openAdminEdit('product', rev)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      icon={<Trash2 size={12} />}
                      onClick={() => void handleModerate('product', rev.id, 'delete')}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
                {rev.title && <p className="text-xs font-bold text-slate-800">{rev.title}</p>}
                <p className="text-xs text-slate-600 whitespace-pre-line">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {!queue || queue.shopReviews.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              No shop reviews match your filters.
            </div>
          ) : (
            queue.shopReviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-white rounded-xl border border-slate-200 p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900">
                        {rev.shopName || rev.shopId}
                      </span>
                      <Badge variant={statusBadgeVariant(rev.moderationStatus)} size="sm">
                        {rev.moderationStatus}
                      </Badge>
                      {rev.reportCount > 0 && (
                        <Badge variant="danger" size="sm">
                          {rev.reportCount} report{rev.reportCount > 1 ? 's' : ''}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-600 mt-1 flex-wrap">
                      <span>by {rev.authorName}</span>
                      <span>Shop: {rev.shopRating}/5</span>
                      <span>Delivery: {rev.deliveryRating}/5</span>
                      <span>Service: {rev.serviceRating}/5</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<CheckCircle2 size={12} />}
                      onClick={() => void handleModerate('shop', rev.id, 'approve')}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<EyeOff size={12} />}
                      onClick={() => void handleModerate('shop', rev.id, 'hide')}
                    >
                      Hide
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<Edit2 size={12} />}
                      onClick={() => openAdminEdit('shop', rev)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      icon={<Trash2 size={12} />}
                      onClick={() => void handleModerate('shop', rev.id, 'delete')}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
                <p className="text-xs text-slate-600 whitespace-pre-line">{rev.feedback}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Admin Edit Modal */}
      {editingTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Admin Edit {editingTarget.type === 'product' ? 'Product' : 'Shop'} Review
              </h3>
              <button
                type="button"
                onClick={() => setEditingTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveAdminEdit} className="p-5 space-y-4">
              {editingTarget.type === 'product' && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Headline</label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full h-9 px-3 text-xs border border-slate-300 rounded-md outline-none focus:border-indigo-600"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Review Text <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={5}
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  className="w-full p-3 text-xs border border-slate-300 rounded-md outline-none focus:border-indigo-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Moderation Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as ModerationStatus)}
                    className="w-full h-9 px-3 text-xs border border-slate-300 rounded-md outline-none focus:border-indigo-600"
                  >
                    <option value="published">Published</option>
                    <option value="flagged">Flagged</option>
                    <option value="hidden">Hidden</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Moderation Note
                  </label>
                  <input
                    type="text"
                    value={editReason}
                    onChange={(e) => setEditReason(e.target.value)}
                    placeholder="Reason for admin edit..."
                    className="w-full h-9 px-3 text-xs border border-slate-300 rounded-md outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <Button type="button" variant="outline" size="sm" onClick={() => setEditingTarget(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" loading={savingEdit}>
                  Save Admin Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Award, Flag, ShieldAlert, Star, Store, Truck } from 'lucide-react';
import { reviewApi } from '../services/reviewApi';
import type { ReviewTargetType, SellerReviewsOverview } from '../types/review.types';
import { StarRatingDisplay } from './StarRating';
import { ReportReviewModal } from './ReportReviewModal';
import PageHeader from '@/components/ui/PageHeader';
import StatsCard from '@/components/ui/StatsCard';
import Badge from '@/components/ui/Badge';

export const ShopkeeperReviewsView: React.FC = () => {
  const [data, setData] = useState<SellerReviewsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'products' | 'shops'>('products');
  const [reportTarget, setReportTarget] = useState<{
    type: ReviewTargetType;
    id: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await reviewApi.getSellerReviews();
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Reviews & Ratings"
        description="Read-only customer feedback across your products and storefronts. Flag abusive or fake reviews for admin moderation."
        breadcrumbs={[
          { label: 'Merchant Hub', href: '/shopkeeper' },
          { label: 'Reviews & Ratings' },
        ]}
      />

      <div className="rounded-lg border border-indigo-200 bg-indigo-50/60 px-4 py-3 text-xs text-indigo-900 flex items-center gap-2">
        <ShieldAlert size={15} className="text-indigo-600 shrink-0" />
        <span>
          Customer reviews are strictly read-only for merchants to preserve marketplace trust. You
          may report policy-violating reviews for platform admin review.
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Avg Product Rating"
          value={
            data?.summary.totalProductReviews
              ? `${data.summary.averageProductRating.toFixed(1)} / 5`
              : '—'
          }
          description={`${data?.summary.totalProductReviews || 0} product reviews`}
          icon={Star}
        />
        <StatsCard
          title="Avg Shop Rating"
          value={
            data?.summary.totalShopReviews
              ? `${data.summary.averageShopRating.toFixed(1)} / 5`
              : '—'
          }
          description={`${data?.summary.totalShopReviews || 0} shop reviews`}
          icon={Store}
        />
        <StatsCard
          title="Delivery Experience"
          value={
            data?.summary.totalShopReviews
              ? `${data.summary.averageDeliveryRating.toFixed(1)} / 5`
              : '—'
          }
          description="Verified delivery feedback"
          icon={Truck}
        />
        <StatsCard
          title="Seller Service"
          value={
            data?.summary.totalShopReviews
              ? `${data.summary.averageServiceRating.toFixed(1)} / 5`
              : '—'
          }
          description="Customer service score"
          icon={Award}
        />
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('products')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
            activeTab === 'products'
              ? 'bg-indigo-600 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Product Reviews ({data?.productReviews.length || 0})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('shops')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
            activeTab === 'shops'
              ? 'bg-indigo-600 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Shop & Delivery Reviews ({data?.shopReviews.length || 0})
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
          Loading merchant reviews...
        </div>
      ) : activeTab === 'products' ? (
        <div className="space-y-3">
          {!data || data.productReviews.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              No product reviews yet.
            </div>
          ) : (
            data.productReviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {rev.productName || 'Product'}
                    </p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <StarRatingDisplay rating={rev.rating} size={13} />
                      <span className="text-xs font-semibold text-slate-700">{rev.authorName}</span>
                      <Badge variant="success" size="sm">
                        Verified Purchase
                      </Badge>
                      <span className="text-[11px] text-slate-400">
                        {new Date(rev.createdAt).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReportTarget({ type: 'product', id: rev.id })}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 cursor-pointer"
                  >
                    <Flag size={12} />
                    <span>Report to Admin</span>
                  </button>
                </div>

                {rev.title && <p className="text-xs font-bold text-slate-800">{rev.title}</p>}
                <p className="text-xs text-slate-600 whitespace-pre-line">{rev.comment}</p>

                {rev.images.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {rev.images.map((img) => (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        key={img.id}
                        src={img.imageUrl}
                        alt="Customer upload"
                        className="w-14 h-14 rounded-md object-cover border border-slate-200"
                      />
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {!data || data.shopReviews.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              No shop reviews yet.
            </div>
          ) : (
            data.shopReviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{rev.shopName || 'Shop'}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-600 flex-wrap">
                      <span className="font-semibold text-slate-800">{rev.authorName}</span>
                      <span>Shop: {rev.shopRating}/5</span>
                      <span>Delivery: {rev.deliveryRating}/5</span>
                      <span>Service: {rev.serviceRating}/5</span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(rev.createdAt).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReportTarget({ type: 'shop', id: rev.id })}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 cursor-pointer"
                  >
                    <Flag size={12} />
                    <span>Report to Admin</span>
                  </button>
                </div>
                <p className="text-xs text-slate-600 whitespace-pre-line">{rev.feedback}</p>
              </div>
            ))
          )}
        </div>
      )}

      <ReportReviewModal
        isOpen={Boolean(reportTarget)}
        reviewType={reportTarget?.type || 'product'}
        reviewId={reportTarget?.id || null}
        onClose={() => setReportTarget(null)}
        onReported={() => void loadData()}
      />
    </div>
  );
};

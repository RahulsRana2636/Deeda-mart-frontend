'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Edit2, Package, Star, Store, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { useReviewStore } from '../store/useReviewStore';
import { reviewApi } from '../services/reviewApi';
import { getApiErrorMessage } from '@/lib/api-client';
import type {
  PendingReviewOrderItem,
  PendingShopReview,
  ProductReview,
  ShopReview,
} from '../types/review.types';
import { StarRatingDisplay } from './StarRating';
import { ProductReviewModal } from './ProductReviewModal';
import { ShopReviewModal } from './ShopReviewModal';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';

export const CustomerMyReviewsView: React.FC = () => {
  const { myReviews, loadingMyReviews, fetchMyReviews } = useReviewStore();
  const [activeTab, setActiveTab] = useState<'pending' | 'products' | 'shops'>('pending');

  const [pendingProductTarget, setPendingProductTarget] = useState<PendingReviewOrderItem | null>(
    null,
  );
  const [editingProductReview, setEditingProductReview] = useState<ProductReview | null>(null);
  const [pendingShopTarget, setPendingShopTarget] = useState<PendingShopReview | null>(null);
  const [editingShopReview, setEditingShopReview] = useState<ShopReview | null>(null);

  useEffect(() => {
    void fetchMyReviews(true).catch(() => {});
  }, [fetchMyReviews]);

  const handleDeleteProductReview = async (id: string) => {
    if (!window.confirm('Delete this product review permanently?')) return;
    try {
      await reviewApi.deleteProductReview(id);
      toast.success('Product review deleted.');
      await fetchMyReviews(true);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete review.'));
    }
  };

  const handleDeleteShopReview = async (id: string) => {
    if (!window.confirm('Delete this shop review permanently?')) return;
    try {
      await reviewApi.deleteShopReview(id);
      toast.success('Shop review deleted.');
      await fetchMyReviews(true);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete shop review.'));
    }
  };

  const pendingCount =
    (myReviews?.pendingProductItems.length || 0) + (myReviews?.pendingShops.length || 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('pending')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === 'pending'
              ? 'bg-indigo-600 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          Awaiting Review ({pendingCount})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('products')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === 'products'
              ? 'bg-indigo-600 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          My Product Reviews ({myReviews?.productReviews.length || 0})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('shops')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === 'shops'
              ? 'bg-indigo-600 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          My Shop Reviews ({myReviews?.shopReviews.length || 0})
        </button>
      </div>

      {loadingMyReviews && !myReviews ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
          Loading your reviews...
        </div>
      ) : activeTab === 'pending' ? (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Package size={16} className="text-indigo-600" />
              <span>Delivered Products Waiting for Your Rating</span>
            </h2>
            {!myReviews || myReviews.pendingProductItems.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                You have reviewed all your delivered products.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {myReviews.pendingProductItems.map((item) => (
                  <div
                    key={item.orderItemId}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <Link
                        href={`/products/${item.productId}`}
                        className="text-xs font-bold text-slate-900 hover:text-indigo-600"
                      >
                        {item.productName}
                      </Link>
                      <p className="text-[11px] text-slate-500">
                        Order #{item.orderNumber} • Sold by {item.shopName}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<Star size={13} />}
                      onClick={() => setPendingProductTarget(item)}
                    >
                      Write Review
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Store size={16} className="text-indigo-600" />
              <span>Delivered Shops & Delivery Experience</span>
            </h2>
            {!myReviews || myReviews.pendingShops.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                No pending shop deliveries to rate.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {myReviews.pendingShops.map((shopItem) => (
                  <div
                    key={shopItem.sellerOrderId}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <Link
                        href={`/shops/${shopItem.shopId}`}
                        className="text-xs font-bold text-slate-900 hover:text-indigo-600"
                      >
                        {shopItem.shopName}
                      </Link>
                      <p className="text-[11px] text-slate-500">Order #{shopItem.orderNumber}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<Star size={13} className="text-amber-500" />}
                      onClick={() => setPendingShopTarget(shopItem)}
                    >
                      Rate Shop & Delivery
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : activeTab === 'products' ? (
        <div className="space-y-4">
          {!myReviews || myReviews.productReviews.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              You have not submitted any product reviews yet.
            </div>
          ) : (
            myReviews.productReviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-white rounded-xl border border-slate-200 p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <Link
                      href={`/products/${rev.productId}`}
                      className="text-sm font-bold text-slate-900 hover:text-indigo-600"
                    >
                      {rev.productName || 'Product'}
                    </Link>
                    <div className="flex items-center gap-2 mt-1">
                      <StarRatingDisplay rating={rev.rating} size={13} />
                      <Badge
                        variant={
                          rev.moderationStatus === 'published'
                            ? 'success'
                            : rev.moderationStatus === 'flagged'
                              ? 'warning'
                              : 'danger'
                        }
                        size="sm"
                      >
                        {rev.moderationStatus}
                      </Badge>
                      {rev.isEdited && (
                        <span className="text-[10px] text-slate-400">(Edited)</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<Edit2 size={12} />}
                      onClick={() => setEditingProductReview(rev)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-rose-600 border-rose-200 hover:bg-rose-50"
                      icon={<Trash2 size={12} />}
                      onClick={() => void handleDeleteProductReview(rev.id)}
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
        <div className="space-y-4">
          {!myReviews || myReviews.shopReviews.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              You have not submitted any shop reviews yet.
            </div>
          ) : (
            myReviews.shopReviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-white rounded-xl border border-slate-200 p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <Link
                      href={`/shops/${rev.shopId}`}
                      className="text-sm font-bold text-slate-900 hover:text-indigo-600"
                    >
                      {rev.shopName || 'Storefront'}
                    </Link>
                    <div className="flex items-center gap-3 text-[11px] text-slate-600 mt-1 flex-wrap">
                      <span>Shop: {rev.shopRating}/5</span>
                      <span>Delivery: {rev.deliveryRating}/5</span>
                      <span>Service: {rev.serviceRating}/5</span>
                      <Badge
                        variant={rev.moderationStatus === 'published' ? 'success' : 'warning'}
                        size="sm"
                      >
                        {rev.moderationStatus}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<Edit2 size={12} />}
                      onClick={() => setEditingShopReview(rev)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-rose-600 border-rose-200 hover:bg-rose-50"
                      icon={<Trash2 size={12} />}
                      onClick={() => void handleDeleteShopReview(rev.id)}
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

      <ProductReviewModal
        isOpen={Boolean(pendingProductTarget || editingProductReview)}
        productId={pendingProductTarget?.productId || editingProductReview?.productId || ''}
        productName={pendingProductTarget?.productName || editingProductReview?.productName || ''}
        defaultOrderItemId={pendingProductTarget?.orderItemId}
        editingReview={editingProductReview}
        onClose={() => {
          setPendingProductTarget(null);
          setEditingProductReview(null);
        }}
        onSaved={() => void fetchMyReviews(true)}
      />

      <ShopReviewModal
        isOpen={Boolean(pendingShopTarget || editingShopReview)}
        sellerOrderId={pendingShopTarget?.sellerOrderId || editingShopReview?.sellerOrderId || null}
        shopName={pendingShopTarget?.shopName || editingShopReview?.shopName || ''}
        editingReview={editingShopReview}
        onClose={() => {
          setPendingShopTarget(null);
          setEditingShopReview(null);
        }}
        onSaved={() => void fetchMyReviews(true)}
      />
    </div>
  );
};

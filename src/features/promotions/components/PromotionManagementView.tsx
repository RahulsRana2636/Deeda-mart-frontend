'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Flame,
  Sparkles,
  Tag,
  Layers,
  Plus,
  Power,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import StatsCard from '@/components/ui/StatsCard';
import { DataTable, type Column } from '@/components/ui/DataTable';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import api from '@/lib/api-client';
import { useShopkeeperShopStore } from '@/features/shopkeeper/shops/store/useShopkeeperShopStore';
import { promotionApi } from '../services/promotionApi';
import type {
  BulkTierDiscountType,
  CreatePromotionPayload,
  Promotion,
  PromotionBulkTier,
  PromotionDiscountType,
  PromotionListSummary,
  PromotionScope,
  PromotionStatusFilter,
  PromotionTargetType,
  PromotionType,
} from '../types/promotion.types';

interface PromotionManagementViewProps {
  mode: 'admin' | 'shopkeeper';
}

interface OptionItem {
  id: string;
  name: string;
  shop_id?: string;
}

function toDatetimeLocalValue(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

const PROMO_TYPE_LABELS: Record<PromotionType, string> = {
  flash_sale: 'Flash Sale',
  festival_campaign: 'Festival Campaign',
  shop_promotion: 'Shop Promotion',
  product_offer: 'Product Offer',
  bulk_discount: 'Bulk Discount',
};

function getStatusBadge(promo: Promotion) {
  const now = Date.now();
  if (!promo.isActive) return <Badge variant="neutral" size="sm">Inactive</Badge>;
  if (Date.parse(promo.startsAt) > now) return <Badge variant="info" size="sm">Scheduled</Badge>;
  if (promo.expiresAt && Date.parse(promo.expiresAt) <= now) {
    return <Badge variant="danger" size="sm">Expired</Badge>;
  }
  return <Badge variant="success" size="sm">Active</Badge>;
}

export const PromotionManagementView: React.FC<PromotionManagementViewProps> = ({ mode }) => {
  const { shops: shopkeeperShops, fetchShopkeeperShops } = useShopkeeperShopStore();
  const [adminShops, setAdminShops] = useState<OptionItem[]>([]);
  const [products, setProducts] = useState<OptionItem[]>([]);

  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [summary, setSummary] = useState<PromotionListSummary>({
    total: 0,
    active: 0,
    scheduled: 0,
    expired: 0,
    inactive: 0,
  });
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<PromotionType | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<PromotionStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<Promotion | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [badgeText, setBadgeText] = useState('');
  const [promoType, setPromoType] = useState<PromotionType>(
    mode === 'admin' ? 'festival_campaign' : 'shop_promotion',
  );
  const [scope, setScope] = useState<PromotionScope>(mode === 'admin' ? 'platform' : 'shop');
  const [shopId, setShopId] = useState('');
  const [targetType, setTargetType] = useState<PromotionTargetType>('all');
  const [discountType, setDiscountType] = useState<PromotionDiscountType>('percentage');
  const [discountValue, setDiscountValue] = useState('15');
  const [minOrderValue, setMinOrderValue] = useState('0');
  const [maxDiscountAmount, setMaxDiscountAmount] = useState('');
  const [buyQuantity, setBuyQuantity] = useState('2');
  const [getQuantity, setGetQuantity] = useState('1');
  const [getDiscountPercent, setGetDiscountPercent] = useState('100');
  const [maxQtyPerUser, setMaxQtyPerUser] = useState('');
  const [flashStockLimit, setFlashStockLimit] = useState('');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [categoriesText, setCategoriesText] = useState('');
  const [bulkTiers, setBulkTiers] = useState<PromotionBulkTier[]>([
    { minQuantity: 3, discountType: 'percentage', discountValue: 5 },
    { minQuantity: 5, discountType: 'percentage', discountValue: 10 },
  ]);
  const [isStackable, setIsStackable] = useState(false);
  const [allowCouponStacking, setAllowCouponStacking] = useState(true);
  const [startsAt, setStartsAt] = useState(toDatetimeLocalValue(new Date().toISOString()));
  const [expiresAt, setExpiresAt] = useState('');
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerSubtitle, setBannerSubtitle] = useState('');

  const availableShops: OptionItem[] =
    mode === 'shopkeeper'
      ? shopkeeperShops.map((s) => ({ id: s.id, name: s.name }))
      : adminShops;

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await promotionApi.listPromotions({
        promoType: typeFilter,
        status: statusFilter,
        search: searchQuery.trim() || undefined,
      });
      setPromotions(res.promotions);
      setSummary(res.summary);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load promotions');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, statusFilter, searchQuery]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (mode === 'shopkeeper') {
      void fetchShopkeeperShops();
      void api
        .get('/api/products/my-products')
        .then((res) => setProducts(res.data?.data || res.data?.products || []))
        .catch(() => {});
    } else {
      void api
        .get('/api/shops/get-all-shops')
        .then((res) => setAdminShops(res.data?.shops || res.data?.data || []))
        .catch(() => {});
      void api
        .get('/api/products/get-all-products')
        .then((res) => setProducts(res.data?.products || res.data?.data || []))
        .catch(() => {});
    }
  }, [mode, fetchShopkeeperShops]);

  const openCreateModal = () => {
    setEditingPromo(null);
    setTitle('');
    setDescription('');
    setBadgeText('');
    const defaultType: PromotionType = mode === 'admin' ? 'festival_campaign' : 'shop_promotion';
    setPromoType(defaultType);
    setScope(mode === 'admin' ? 'platform' : 'shop');
    setShopId(availableShops[0]?.id || '');
    setTargetType('all');
    setDiscountType('percentage');
    setDiscountValue('15');
    setMinOrderValue('0');
    setMaxDiscountAmount('');
    setBuyQuantity('2');
    setGetQuantity('1');
    setGetDiscountPercent('100');
    setMaxQtyPerUser('');
    setFlashStockLimit('');
    setSelectedProductIds([]);
    setCategoriesText('');
    setBulkTiers([
      { minQuantity: 3, discountType: 'percentage', discountValue: 5 },
      { minQuantity: 5, discountType: 'percentage', discountValue: 10 },
    ]);
    setIsStackable(false);
    setAllowCouponStacking(true);
    setStartsAt(toDatetimeLocalValue(new Date().toISOString()));
    setExpiresAt('');
    setBannerTitle('');
    setBannerSubtitle('');
    setIsModalOpen(true);
  };

  const openEditModal = (promo: Promotion) => {
    setEditingPromo(promo);
    setTitle(promo.title);
    setDescription(promo.description || '');
    setBadgeText(promo.badgeText || '');
    setPromoType(promo.promoType);
    setScope(promo.scope);
    setShopId(promo.shopId || '');
    setTargetType(promo.targetType);
    setDiscountType(promo.discountType);
    setDiscountValue(promo.discountValue !== null ? String(promo.discountValue) : '10');
    setMinOrderValue(String(promo.minOrderValue || 0));
    setMaxDiscountAmount(promo.maxDiscountAmount ? String(promo.maxDiscountAmount) : '');
    setBuyQuantity(promo.buyQuantity ? String(promo.buyQuantity) : '2');
    setGetQuantity(promo.getQuantity ? String(promo.getQuantity) : '1');
    setGetDiscountPercent(promo.getDiscountPercent ? String(promo.getDiscountPercent) : '100');
    setMaxQtyPerUser(promo.maxQtyPerUser ? String(promo.maxQtyPerUser) : '');
    const firstLimit = promo.productTargets?.find((t) => t.flashStockLimit)?.flashStockLimit;
    setFlashStockLimit(firstLimit ? String(firstLimit) : '');
    setSelectedProductIds((promo.productTargets || []).map((pt) => pt.productId));
    setCategoriesText((promo.categoryNames || []).join(', '));
    setBulkTiers(
      promo.bulkTiers?.length
        ? promo.bulkTiers
        : [{ minQuantity: 3, discountType: 'percentage', discountValue: 5 }],
    );
    setIsStackable(promo.isStackable);
    setAllowCouponStacking(promo.allowCouponStacking);
    setStartsAt(toDatetimeLocalValue(promo.startsAt));
    setExpiresAt(toDatetimeLocalValue(promo.expiresAt));
    setBannerTitle(promo.bannerTitle || '');
    setBannerSubtitle(promo.bannerSubtitle || '');
    setIsModalOpen(true);
  };

  const handlePromoTypeChange = (nextType: PromotionType) => {
    setPromoType(nextType);
    if (nextType === 'festival_campaign') {
      setScope('platform');
      if (discountType === 'tiered' || discountType === 'buy_x_get_y') {
        setDiscountType('percentage');
      }
    } else if (nextType === 'shop_promotion') {
      setScope('shop');
      setTargetType('all');
      if (discountType === 'tiered' || discountType === 'buy_x_get_y') {
        setDiscountType('percentage');
      }
    } else if (nextType === 'bulk_discount') {
      setDiscountType('tiered');
    } else if (discountType === 'tiered') {
      setDiscountType('percentage');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const parsedFlashLimit =
        promoType === 'flash_sale' && flashStockLimit.trim()
          ? Number(flashStockLimit)
          : null;

      const payload: CreatePromotionPayload = {
        title: title.trim(),
        description: description.trim() || null,
        badgeText: badgeText.trim() || null,
        promoType,
        scope: mode === 'shopkeeper' ? 'shop' : scope,
        shopId: (mode === 'shopkeeper' || scope === 'shop') ? shopId || null : null,
        targetType,
        discountType,
        discountValue:
          discountType === 'percentage' || discountType === 'fixed'
            ? Number(discountValue)
            : null,
        minOrderValue: Number(minOrderValue || 0),
        maxDiscountAmount: maxDiscountAmount.trim() ? Number(maxDiscountAmount) : null,
        buyQuantity: discountType === 'buy_x_get_y' ? Number(buyQuantity) : null,
        getQuantity: discountType === 'buy_x_get_y' ? Number(getQuantity) : null,
        getDiscountPercent: discountType === 'buy_x_get_y' ? Number(getDiscountPercent) : null,
        maxQtyPerUser: maxQtyPerUser.trim() ? Number(maxQtyPerUser) : null,
        isStackable,
        allowCouponStacking,
        startsAt: startsAt ? new Date(startsAt).toISOString() : new Date().toISOString(),
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        bannerTitle: bannerTitle.trim() || null,
        bannerSubtitle: bannerSubtitle.trim() || null,
        productTargets:
          targetType === 'products'
            ? selectedProductIds.map((pid) => ({
                productId: pid,
                flashStockLimit: parsedFlashLimit,
              }))
            : [],
        categoryNames:
          targetType === 'categories'
            ? categoriesText
                .split(',')
                .map((c) => c.trim())
                .filter(Boolean)
            : [],
        bulkTiers: discountType === 'tiered' ? bulkTiers : [],
      };

      if (editingPromo) {
        await promotionApi.updatePromotion(editingPromo.id, payload);
        toast.success('Promotion updated');
      } else {
        await promotionApi.createPromotion(payload);
        toast.success('Promotion created');
      }
      setIsModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save promotion');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (promo: Promotion) => {
    try {
      await promotionApi.togglePromotionStatus(promo.id, !promo.isActive);
      toast.success(`Promotion ${!promo.isActive ? 'activated' : 'deactivated'}`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const handleDelete = async (promo: Promotion) => {
    if (!window.confirm(`Delete promotion "${promo.title}"?`)) return;
    try {
      await promotionApi.deletePromotion(promo.id);
      toast.success('Promotion deleted');
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete promotion');
    }
  };

  const filteredProducts =
    (mode === 'shopkeeper' || scope === 'shop') && shopId
      ? products.filter((p) => !p.shop_id || p.shop_id === shopId)
      : products;

  const columns: Column<Promotion>[] = [
    {
      key: 'title',
      header: 'Promotion',
      render: (p) => (
        <div>
          <p className="font-bold text-slate-900">{p.title}</p>
          <p className="text-[11px] text-slate-500">
            {PROMO_TYPE_LABELS[p.promoType]} • {p.fundedBy === 'platform' ? 'Platform Funded' : `Seller Funded (${p.shopName || 'Shop'})`}
          </p>
        </div>
      ),
    },
    {
      key: 'rule',
      header: 'Discount Rule',
      render: (p) => (
        <span className="text-xs font-semibold text-indigo-700">
          {p.discountType === 'percentage' && `${p.discountValue}% off`}
          {p.discountType === 'fixed' && `₹${p.discountValue} off`}
          {p.discountType === 'buy_x_get_y' && `Buy ${p.buyQuantity} Get ${p.getQuantity}`}
          {p.discountType === 'tiered' && `${p.bulkTiers?.length || 0} bulk tiers`}
        </span>
      ),
    },
    {
      key: 'target',
      header: 'Target',
      render: (p) => (
        <span className="text-xs text-slate-600 capitalize">
          {p.targetType}
          {p.targetType === 'products' ? ` (${p.productTargets?.length || 0})` : ''}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => getStatusBadge(p),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (p) => (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => void handleToggle(p)}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
            title={p.isActive ? 'Deactivate' : 'Activate'}
          >
            <Power size={14} />
          </button>
          <button
            onClick={() => openEditModal(p)}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
            title="Edit"
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={() => void handleDelete(p)}
            className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer"
            title="Delete"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={mode === 'admin' ? 'Promotions & Campaigns' : 'Shop Promotions & Offers'}
        description="Manage flash sales, festival campaigns, shop promotions, product offers, and bulk purchase tiers."
        actions={
          <Button variant="primary" icon={<Plus size={16} />} onClick={openCreateModal}>
            Create Promotion
          </Button>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatsCard title="Total Promotions" value={summary.total} icon={Tag} />
        <StatsCard title="Live Active" value={summary.active} icon={Flame} />
        <StatsCard title="Scheduled" value={summary.scheduled} icon={Sparkles} />
        <StatsCard title="Expired / Inactive" value={summary.expired + summary.inactive} icon={Layers} />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-xl border border-slate-200">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search promotions..."
          className="px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 min-w-[200px]"
        />
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as PromotionType | 'all')}
          className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
        >
          <option value="all">All Types</option>
          <option value="flash_sale">Flash Sales</option>
          {mode === 'admin' && <option value="festival_campaign">Festival Campaigns</option>}
          <option value="shop_promotion">Shop Promotions</option>
          <option value="product_offer">Product Offers</option>
          <option value="bulk_discount">Bulk Discounts</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as PromotionStatusFilter)}
          className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="scheduled">Scheduled</option>
          <option value="expired">Expired</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {!loading && promotions.length === 0 ? (
        <EmptyState
          title="No promotions configured yet"
          description="Create your first flash sale, shop promotion, product offer, or bulk discount tier."
          actionLabel="Create Promotion"
          onAction={openCreateModal}
        />
      ) : (
        <DataTable columns={columns} data={promotions} loading={loading} getId={(p) => p.id} />
      )}

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editingPromo ? 'Edit Promotion' : 'Create Promotion'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Promotion Type</label>
                  <select
                    disabled={Boolean(editingPromo)}
                    value={promoType}
                    onChange={(e) => handlePromoTypeChange(e.target.value as PromotionType)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                  >
                    {mode === 'admin' && (
                      <option value="festival_campaign">Festival Campaign (Platform)</option>
                    )}
                    <option value="flash_sale">Flash Sale</option>
                    <option value="shop_promotion">Shop Promotion</option>
                    <option value="product_offer">Product Offer (incl. Buy X Get Y)</option>
                    <option value="bulk_discount">Bulk Purchase Discount</option>
                  </select>
                </div>

                {mode === 'admin' && promoType !== 'festival_campaign' && promoType !== 'shop_promotion' && (
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Funding Scope</label>
                    <select
                      disabled={Boolean(editingPromo)}
                      value={scope}
                      onChange={(e) => setScope(e.target.value as PromotionScope)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                    >
                      <option value="platform">Platform Funded</option>
                      <option value="shop">Shop Funded (Seller)</option>
                    </select>
                  </div>
                )}

                {(mode === 'shopkeeper' || scope === 'shop') && (
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Shop</label>
                    <select
                      disabled={Boolean(editingPromo)}
                      value={shopId}
                      onChange={(e) => setShopId(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                    >
                      <option value="">Select shop...</option>
                      {availableShops.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Title *</label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Diwali Mega Sale 20% Off"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Badge Label</label>
                  <input
                    value={badgeText}
                    onChange={(e) => setBadgeText(e.target.value)}
                    placeholder="e.g., Flash Deal / Festive"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>

              {/* Discount Configuration */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Discount Type</label>
                    <select
                      value={discountType}
                      onChange={(e) => setDiscountType(e.target.value as PromotionDiscountType)}
                      disabled={promoType === 'bulk_discount'}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed Amount (₹)</option>
                      {(promoType === 'product_offer' || promoType === 'flash_sale') && (
                        <option value="buy_x_get_y">Buy X Get Y</option>
                      )}
                      {promoType === 'bulk_discount' && (
                        <option value="tiered">Quantity Tiers</option>
                      )}
                    </select>
                  </div>

                  {(discountType === 'percentage' || discountType === 'fixed') && (
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">
                        {discountType === 'percentage' ? 'Discount (%)' : 'Discount (₹)'}
                      </label>
                      <input
                        type="number"
                        min="1"
                        max={discountType === 'percentage' ? 100 : undefined}
                        value={discountValue}
                        onChange={(e) => setDiscountValue(e.target.value)}
                        required
                        className="w-full px-3 py-2 rounded-lg border border-slate-200"
                      />
                    </div>
                  )}

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Min Order Value (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={minOrderValue}
                      onChange={(e) => setMinOrderValue(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200"
                    />
                  </div>
                </div>

                {discountType === 'buy_x_get_y' && (
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Buy Qty</label>
                      <input
                        type="number"
                        min="1"
                        value={buyQuantity}
                        onChange={(e) => setBuyQuantity(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Get Qty</label>
                      <input
                        type="number"
                        min="1"
                        value={getQuantity}
                        onChange={(e) => setGetQuantity(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Get Discount %</label>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={getDiscountPercent}
                        onChange={(e) => setGetDiscountPercent(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200"
                      />
                    </div>
                  </div>
                )}

                {discountType === 'tiered' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-700">Bulk Quantity Tiers</span>
                      <button
                        type="button"
                        onClick={() =>
                          setBulkTiers((prev) => [
                            ...prev,
                            {
                              minQuantity: (prev[prev.length - 1]?.minQuantity || 2) + 2,
                              discountType: 'percentage',
                              discountValue: 15,
                            },
                          ])
                        }
                        className="text-indigo-600 font-bold hover:underline cursor-pointer"
                      >
                        + Add Tier
                      </button>
                    </div>
                    {bulkTiers.map((tier, idx) => (
                      <div key={idx} className="grid grid-cols-4 gap-2 items-center">
                        <input
                          type="number"
                          min="2"
                          value={tier.minQuantity}
                          onChange={(e) =>
                            setBulkTiers((prev) =>
                              prev.map((t, i) =>
                                i === idx ? { ...t, minQuantity: Number(e.target.value) } : t,
                              ),
                            )
                          }
                          placeholder="Min Qty"
                          className="px-2 py-1.5 rounded border border-slate-200"
                        />
                        <select
                          value={tier.discountType}
                          onChange={(e) =>
                            setBulkTiers((prev) =>
                              prev.map((t, i) =>
                                i === idx
                                  ? { ...t, discountType: e.target.value as BulkTierDiscountType }
                                  : t,
                              ),
                            )
                          }
                          className="px-2 py-1.5 rounded border border-slate-200 bg-white"
                        >
                          <option value="percentage">% Off</option>
                          <option value="fixed_per_unit">₹ Off / Unit</option>
                          <option value="fixed_total">₹ Flat Off</option>
                        </select>
                        <input
                          type="number"
                          min="1"
                          value={tier.discountValue}
                          onChange={(e) =>
                            setBulkTiers((prev) =>
                              prev.map((t, i) =>
                                i === idx ? { ...t, discountValue: Number(e.target.value) } : t,
                              ),
                            )
                          }
                          className="px-2 py-1.5 rounded border border-slate-200"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setBulkTiers((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-rose-600 font-semibold cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Targeting */}
              {promoType !== 'shop_promotion' && (
                <div className="space-y-2">
                  <label className="font-semibold text-slate-700 block">Target Scope</label>
                  <select
                    value={targetType}
                    onChange={(e) => setTargetType(e.target.value as PromotionTargetType)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="all">All Eligible Products</option>
                    <option value="products">Specific Products</option>
                    <option value="categories">Specific Categories</option>
                  </select>

                  {targetType === 'categories' && (
                    <input
                      value={categoriesText}
                      onChange={(e) => setCategoriesText(e.target.value)}
                      placeholder="Electronics, Fashion, Groceries (comma-separated)"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200"
                    />
                  )}

                  {targetType === 'products' && (
                    <div className="space-y-2">
                      <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-lg p-2 space-y-1">
                        {filteredProducts.map((prod) => (
                          <label key={prod.id} className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={selectedProductIds.includes(prod.id)}
                              onChange={(e) => {
                                setSelectedProductIds((prev) =>
                                  e.target.checked
                                    ? [...prev, prod.id]
                                    : prev.filter((id) => id !== prod.id),
                                );
                              }}
                            />
                            <span className="text-slate-700 truncate">{prod.name}</span>
                          </label>
                        ))}
                      </div>
                      {promoType === 'flash_sale' && (
                        <input
                          type="number"
                          min="1"
                          value={flashStockLimit}
                          onChange={(e) => setFlashStockLimit(e.target.value)}
                          placeholder="Flash Sale Stock Cap per product (optional)"
                          className="w-full px-3 py-2 rounded-lg border border-slate-200"
                        />
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Schedule & Stacking */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Starts At</label>
                  <input
                    type="datetime-local"
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Expires At (optional)</label>
                  <input
                    type="datetime-local"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowCouponStacking}
                    onChange={(e) => setAllowCouponStacking(e.target.checked)}
                  />
                  <span>Allow stacking with coupons</span>
                </label>
                {promoType === 'festival_campaign' && (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isStackable}
                      onChange={(e) => setIsStackable(e.target.checked)}
                    />
                    <span>Stackable with shop promotions</span>
                  </label>
                )}
              </div>

              {promoType === 'festival_campaign' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Banner Headline</label>
                    <input
                      value={bannerTitle}
                      onChange={(e) => setBannerTitle(e.target.value)}
                      placeholder="Grand Festive Celebration!"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Banner Subtitle</label>
                    <input
                      value={bannerSubtitle}
                      onChange={(e) => setBannerSubtitle(e.target.value)}
                      placeholder="Extra savings across top categories"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <Button variant="secondary" type="button" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" type="submit" loading={submitting}>
                  {editingPromo ? 'Save Changes' : 'Create Promotion'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

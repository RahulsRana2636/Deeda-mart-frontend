'use client';

import React, { useState, useEffect } from 'react';
import { X, RotateCcw, Wallet, ShieldAlert } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '@/components/ui/Button';
import type { Order, SellerOrder } from '@/features/orders/types/order.types';
import { formatPaise } from '@/features/orders/utils/order.utils';
import { postPurchaseApi } from '../services/postPurchaseApi';
import {
  DISPUTE_CATEGORY_OPTIONS,
  RETURN_REASON_OPTIONS,
  type DisputeCategory,
  type ReturnReasonCode,
  type ReturnResolutionType,
} from '../types/postPurchase.types';
import { EvidenceImageUploader, type EvidenceDraftItem } from './PostPurchaseBadges';

export const RequestReturnModal: React.FC<{
  isOpen: boolean;
  order: Order;
  sellerOrder: SellerOrder | null;
  onClose: () => void;
  onSuccess: () => void;
}> = ({ isOpen, order, sellerOrder, onClose, onSuccess }) => {
  const [resolutionType, setResolutionType] = useState<ReturnResolutionType>('refund');
  const [reasonCode, setReasonCode] = useState<ReturnReasonCode>('damaged_item');
  const [reasonDetails, setReasonDetails] = useState('');
  const [selectedQty, setSelectedQty] = useState<Record<string, number>>({});
  const [evidence, setEvidence] = useState<EvidenceDraftItem[]>([]);
  const [upiId, setUpiId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (sellerOrder && isOpen) {
      const initial: Record<string, number> = {};
      for (const item of sellerOrder.items || []) {
        const remaining = Math.max(0, item.quantity - (item.refundedQuantity || 0));
        if (remaining > 0) initial[item.id] = remaining;
      }
      setSelectedQty(initial);
      setReasonDetails('');
      setEvidence([]);
      setUpiId('');
      setResolutionType('refund');
    }
  }, [sellerOrder, isOpen]);

  if (!isOpen || !sellerOrder) return null;

  const isCod = (order.paymentMethod || '').toLowerCase() === 'cod';
  const items = sellerOrder.items || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenItems = Object.entries(selectedQty)
      .filter(([, qty]) => qty > 0)
      .map(([orderItemId, quantity]) => ({ orderItemId, quantity }));

    if (chosenItems.length === 0) {
      toast.error('Please select at least one item quantity to return.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await postPurchaseApi.createReturnRequest(
        {
          orderId: order.orderId,
          sellerOrderId: sellerOrder.id,
          resolutionType,
          reasonCode,
          reasonDetails: reasonDetails.trim() || undefined,
          items: chosenItems,
          evidence,
          payoutDestination: isCod && upiId.trim() ? { upiId: upiId.trim() } : undefined,
        },
        `ret-${order.orderId}-${sellerOrder.id}-${Date.now()}`,
      );
      toast.success(`Return ${created.returnNumber} submitted successfully.`);
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit return request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={submitting ? undefined : onClose} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" />
      <div className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
        <button
          onClick={onClose}
          disabled={submitting}
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer"
          aria-label="Close"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center">
            <RotateCcw size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Request Return or Exchange</h3>
            <p className="text-xs text-slate-500">
              {sellerOrder.shopNameSnapshot} • #{sellerOrder.sellerOrderNumber}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">Select Items & Quantity</label>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {items.map((item) => {
                const maxQty = Math.max(0, item.quantity - (item.refundedQuantity || 0));
                const qty = selectedQty[item.id] ?? 0;
                return (
                  <div key={item.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{item.productName}</p>
                      <p className="text-slate-500">
                        {formatPaise(item.unitPrice)} × {item.quantity} (Eligible: {maxQty})
                      </p>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={maxQty}
                      disabled={maxQty === 0}
                      value={qty}
                      onChange={(e) =>
                        setSelectedQty((prev) => ({
                          ...prev,
                          [item.id]: Math.max(0, Math.min(maxQty, Number(e.target.value) || 0)),
                        }))
                      }
                      className="w-16 h-8 px-2 rounded-lg border border-slate-300 text-center font-semibold text-slate-900"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Resolution Preference</label>
              <select
                value={resolutionType}
                onChange={(e) => setResolutionType(e.target.value as ReturnResolutionType)}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white"
              >
                <option value="refund">Refund to Payment Method</option>
                <option value="replacement">Free Replacement</option>
                <option value="exchange">Size / Variant Exchange</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Return Reason</label>
              <select
                value={reasonCode}
                onChange={(e) => setReasonCode(e.target.value as ReturnReasonCode)}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white"
              >
                {RETURN_REASON_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Additional Details</label>
            <textarea
              rows={3}
              value={reasonDetails}
              onChange={(e) => setReasonDetails(e.target.value)}
              placeholder="Describe the issue (e.g. packaging torn, wrong color, missing cable)..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {isCod && resolutionType === 'refund' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                UPI ID for COD Refund Payout
              </label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="e.g. customer@okicici"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900"
              />
            </div>
          )}

          <EvidenceImageUploader images={evidence} onChange={setEvidence} />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={submitting}>
              Submit Return Request
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const RequestRefundModal: React.FC<{
  isOpen: boolean;
  order: Order;
  onClose: () => void;
  onSuccess: () => void;
}> = ({ isOpen, order, onClose, onSuccess }) => {
  const [reason, setReason] = useState('');
  const [upiId, setUpiId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;
  const isCod = (order.paymentMethod || '').toLowerCase() === 'cod';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      toast.error('Please enter a refund reason.');
      return;
    }
    setSubmitting(true);
    try {
      await postPurchaseApi.requestCustomerRefund(
        {
          orderId: order.orderId,
          reason: reason.trim(),
          refundChannel: isCod ? 'cod_bank_payout' : 'razorpay_original',
          payoutDestination: isCod && upiId.trim() ? { upiId: upiId.trim() } : undefined,
        },
        `cust-rfd-${order.orderId}-${Date.now()}`,
      );
      toast.success('Refund request submitted.');
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to request refund.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={submitting ? undefined : onClose} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" />
      <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
        <button
          onClick={onClose}
          disabled={submitting}
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center">
            <Wallet size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Request Refund</h3>
            <p className="text-xs text-slate-500">Order #{order.orderNumber} • {formatPaise(order.grandTotal)}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Reason for Refund</label>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why you are requesting a refund..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900"
            />
          </div>
          {isCod && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Payout UPI ID</label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="e.g. name@upi"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900"
              />
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={submitting}>
              Request Refund
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const RaiseDisputeModal: React.FC<{
  isOpen: boolean;
  orderId: string;
  orderNumber?: string;
  sellerOrderId?: string;
  returnRequestId?: string;
  defaultAmount?: number;
  defaultCategory?: DisputeCategory;
  onClose: () => void;
  onSuccess: () => void;
}> = ({
  isOpen,
  orderId,
  orderNumber,
  sellerOrderId,
  returnRequestId,
  defaultAmount = 0,
  defaultCategory = 'other',
  onClose,
  onSuccess,
}) => {
  const [category, setCategory] = useState<DisputeCategory>(defaultCategory);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [claimedAmount, setClaimedAmount] = useState(String(defaultAmount || ''));
  const [evidence, setEvidence] = useState<EvidenceDraftItem[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCategory(defaultCategory);
      setClaimedAmount(defaultAmount > 0 ? String(defaultAmount) : '');
      setTitle('');
      setDescription('');
      setEvidence([]);
    }
  }, [isOpen, defaultCategory, defaultAmount]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 4 || description.trim().length < 10) {
      toast.error('Please enter a descriptive title and at least 10 characters of explanation.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await postPurchaseApi.createDispute(
        {
          orderId,
          sellerOrderId,
          returnRequestId,
          category,
          title: title.trim(),
          description: description.trim(),
          claimedAmount: Number(claimedAmount) || 0,
          priority: returnRequestId ? 'high' : 'normal',
          evidence,
        },
        `dsp-${orderId}-${returnRequestId || 'ord'}-${Date.now()}`,
      );
      toast.success(`Dispute ${created.disputeNumber} opened for Admin review.`);
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to raise dispute.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={submitting ? undefined : onClose} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" />
      <div className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
        <button
          onClick={onClose}
          disabled={submitting}
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center">
            <ShieldAlert size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Raise a Dispute</h3>
            <p className="text-xs text-slate-500">Order #{orderNumber || orderId}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Issue Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DisputeCategory)}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white"
              >
                {DISPUTE_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Claimed Amount (INR)</label>
              <input
                type="number"
                min={0}
                step="1"
                value={claimedAmount}
                onChange={(e) => setClaimedAmount(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Summary Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Return rejected despite damaged product photos"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Detailed Explanation</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide details for our Admin resolution team..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900"
            />
          </div>

          <EvidenceImageUploader images={evidence} onChange={setEvidence} label="Supporting Photos" />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={submitting}>
              Submit Dispute
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  RotateCcw,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Truck,
  PackageCheck,
  Repeat,
  Eye,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import PageHeader from '@/components/ui/PageHeader';
import { formatPaise, formatOrderDate } from '@/features/orders/utils/order.utils';
import { postPurchaseApi } from '../services/postPurchaseApi';
import type { ReturnInspectionCondition, ReturnRequest } from '../types/postPurchase.types';
import { PostPurchaseStatusBadge } from './PostPurchaseBadges';

export const ShopkeeperReturnsView: React.FC = () => {
  const [returnsList, setReturnsList] = useState<ReturnRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const [evidenceTarget, setEvidenceTarget] = useState<ReturnRequest | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ReturnRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const [inspectTarget, setInspectTarget] = useState<ReturnRequest | null>(null);
  const [inspectionCondition, setInspectionCondition] = useState<ReturnInspectionCondition>('resellable');
  const [inspectionNotes, setInspectionNotes] = useState('');

  const [replaceTarget, setReplaceTarget] = useState<ReturnRequest | null>(null);
  const [courierCode, setCourierCode] = useState('delhivery');
  const [replacementNotes, setReplacementNotes] = useState('');

  const loadReturns = useCallback(async () => {
    setLoading(true);
    try {
      const res = await postPurchaseApi.getSellerReturns({ status: statusFilter, limit: 30 });
      setReturnsList(res.returns || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load seller return requests.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadReturns();
  }, [loadReturns]);

  const handleApprove = async (ret: ReturnRequest) => {
    setBusyId(ret.id);
    try {
      await postPurchaseApi.reviewReturn(ret.id, {
        decision: 'approved',
        sellerNotes: 'Return approved by seller',
      });
      toast.success(`Approved ${ret.returnNumber}`);
      await loadReturns();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Approval failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    if (!rejectionReason.trim()) {
      toast.error('Please enter a mandatory rejection reason.');
      return;
    }
    setBusyId(rejectTarget.id);
    try {
      await postPurchaseApi.reviewReturn(rejectTarget.id, {
        decision: 'rejected',
        rejectionReason: rejectionReason.trim(),
      });
      toast.success(`Rejected ${rejectTarget.returnNumber}`);
      setRejectTarget(null);
      setRejectionReason('');
      await loadReturns();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Rejection failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickStep = async (
    ret: ReturnRequest,
    action: 'schedule_pickup' | 'mark_in_transit' | 'mark_received' | 'complete_replacement' | 'complete_refund',
  ) => {
    setBusyId(ret.id);
    try {
      const updated = await postPurchaseApi.processReturnStep(
        ret.id,
        {
          action,
          reverseCourierName: action === 'schedule_pickup' ? 'Delhivery Reverse' : undefined,
        },
        action === 'complete_refund' ? `complete-refund-${ret.id}-${Date.now()}` : undefined,
      );
      const refundStatus = String(updated?.refundResult?.refundStatus || '').toLowerCase();
      if (action === 'complete_refund') {
        if (updated.status === 'completed' || refundStatus === 'succeeded') {
          toast.success(`Refund settled and return ${ret.returnNumber} completed.`);
        } else {
          toast.info(
            `Gateway refund for ${ret.returnNumber} is still ${refundStatus || 'pending'} settlement.`,
          );
        }
      } else {
        toast.success(`Updated ${ret.returnNumber}`);
      }
      await loadReturns();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update return step.');
    } finally {
      setBusyId(null);
    }
  };

  const handleInspectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectTarget) return;
    setBusyId(inspectTarget.id);
    try {
      const updated = await postPurchaseApi.processReturnStep(
        inspectTarget.id,
        {
          action: 'inspect',
          inspectionCondition,
          inspectionNotes: inspectionNotes.trim() || undefined,
          triggerRefundOnInspect: inspectTarget.resolutionType === 'refund',
        },
        `inspect-${inspectTarget.id}-${Date.now()}`,
      );
      const refundStatus = String(updated?.refundResult?.refundStatus || '').toLowerCase();
      if (inspectTarget.resolutionType === 'refund') {
        if (updated.status === 'completed' || refundStatus === 'succeeded') {
          toast.success(`Inspected ${inspectTarget.returnNumber} and completed refund.`);
        } else {
          toast.info(
            `Inspected ${inspectTarget.returnNumber}; refund is ${refundStatus || 'pending'} gateway settlement. Use Sync / Complete Refund to check completion.`,
          );
        }
      } else {
        toast.success(`Inspection recorded for ${inspectTarget.returnNumber}.`);
      }
      setInspectTarget(null);
      setInspectionNotes('');
      await loadReturns();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Inspection / refund failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReplaceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replaceTarget) return;
    setBusyId(replaceTarget.id);
    try {
      await postPurchaseApi.processReturnStep(replaceTarget.id, {
        action: 'dispatch_replacement',
        courierCode,
        serviceType: 'surface',
        replacementNotes: replacementNotes.trim() || `Replacement dispatched via ${courierCode}`,
      });
      toast.success(`Replacement dispatched for ${replaceTarget.returnNumber}`);
      setReplaceTarget(null);
      setReplacementNotes('');
      await loadReturns();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Replacement dispatch failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeader
          title="Returns & Exchanges"
          description="Review customer evidence, approve or reject return requests, process inspections, and coordinate replacements."
        />
        <Button size="sm" variant="outline" onClick={() => void loadReturns()} icon={<RefreshCw size={14} />}>
          Refresh
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { label: 'All Returns', value: 'all' },
          { label: 'Needs Review', value: 'requested,under_review' },
          { label: 'Approved & Reverse Transit', value: 'approved,overridden_approved,pickup_scheduled,in_transit,received_by_seller' },
          { label: 'Inspected / Replacement', value: 'inspected,replacement_dispatched' },
          { label: 'Completed', value: 'completed' },
          { label: 'Rejected / Disputed', value: 'rejected,disputed' },
        ].map((tab) => (
          <button
            key={tab.value}
            onClick={() => setStatusFilter(tab.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
              statusFilter === tab.value
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-36 rounded-xl" />
          <Skeleton className="h-36 rounded-xl" />
        </div>
      ) : returnsList.length === 0 ? (
        <EmptyState
          icon={RotateCcw}
          title="No Return Requests"
          description="Customer return and exchange requests for your shop will appear here."
        />
      ) : (
        <div className="space-y-4">
          {returnsList.map((ret) => {
            const isBusy = busyId === ret.id;
            return (
              <div key={ret.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-sm text-slate-900">{ret.returnNumber}</span>
                      <PostPurchaseStatusBadge status={ret.status} />
                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[11px] font-semibold capitalize">
                        {ret.resolutionType}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Order #{ret.orderNumber || ret.orderId} • Customer: {ret.customerName || 'Buyer'} •{' '}
                      {formatPaise(ret.requestedRefundAmount)} • {formatOrderDate(ret.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setEvidenceTarget(ret)}
                      icon={<Eye size={13} />}
                    >
                      Evidence ({ret.evidence.length})
                    </Button>

                    {(ret.status === 'requested' || ret.status === 'under_review') && (
                      <>
                        <Button
                          size="sm"
                          loading={isBusy}
                          onClick={() => void handleApprove(ret)}
                          icon={<CheckCircle2 size={13} />}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-rose-600 border-rose-200 hover:bg-rose-50"
                          onClick={() => {
                            setRejectTarget(ret);
                            setRejectionReason('');
                          }}
                          icon={<XCircle size={13} />}
                        >
                          Reject
                        </Button>
                      </>
                    )}

                    {(ret.status === 'approved' || ret.status === 'overridden_approved') && (
                      <Button
                        size="sm"
                        variant="outline"
                        loading={isBusy}
                        onClick={() => void handleQuickStep(ret, 'schedule_pickup')}
                        icon={<Truck size={13} />}
                      >
                        Schedule Reverse Pickup
                      </Button>
                    )}

                    {ret.status === 'pickup_scheduled' && (
                      <Button
                        size="sm"
                        variant="outline"
                        loading={isBusy}
                        onClick={() => void handleQuickStep(ret, 'mark_in_transit')}
                      >
                        Mark In Transit
                      </Button>
                    )}

                    {['approved', 'overridden_approved', 'pickup_scheduled', 'in_transit'].includes(ret.status) && (
                      <Button
                        size="sm"
                        variant="outline"
                        loading={isBusy}
                        onClick={() => void handleQuickStep(ret, 'mark_received')}
                        icon={<PackageCheck size={13} />}
                      >
                        Mark Received
                      </Button>
                    )}

                    {['approved', 'overridden_approved', 'pickup_scheduled', 'in_transit', 'received_by_seller'].includes(ret.status) && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setInspectTarget(ret);
                          setInspectionCondition('resellable');
                          setInspectionNotes('');
                        }}
                      >
                        Inspect &amp; {ret.resolutionType === 'refund' ? 'Refund' : 'Record'}
                      </Button>
                    )}

                    {(ret.resolutionType === 'replacement' || ret.resolutionType === 'exchange') &&
                      ['approved', 'overridden_approved', 'received_by_seller', 'inspected'].includes(ret.status) && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setReplaceTarget(ret);
                            setReplacementNotes('');
                          }}
                          icon={<Repeat size={13} />}
                        >
                          Coordinate Replacement
                        </Button>
                      )}

                    {ret.status === 'inspected' && ret.resolutionType === 'refund' && (
                      <Button
                        size="sm"
                        loading={isBusy}
                        onClick={() => void handleQuickStep(ret, 'complete_refund')}
                        icon={<CheckCircle2 size={13} />}
                      >
                        Sync / Complete Refund
                      </Button>
                    )}

                    {ret.status === 'replacement_dispatched' && (
                      <Button
                        size="sm"
                        loading={isBusy}
                        onClick={() => void handleQuickStep(ret, 'complete_replacement')}
                      >
                        Complete Exchange
                      </Button>
                    )}
                  </div>
                </div>

                <div className="text-xs text-slate-700 space-y-2">
                  <p>
                    <span className="font-semibold">Customer Reason:</span>{' '}
                    <span className="capitalize">{ret.reasonCode.replace(/_/g, ' ')}</span>
                    {ret.reasonDetails ? ` — ${ret.reasonDetails}` : ''}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ret.items.map((item) => (
                      <div key={item.id} className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 flex justify-between">
                        <span className="font-medium truncate">{item.productName} × {item.quantity}</span>
                        <span className="font-semibold">{formatPaise(item.refundableLineAmount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Evidence Review Modal */}
      {evidenceTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setEvidenceTarget(null)} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" />
          <div className="relative z-10 w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Return Evidence • {evidenceTarget.returnNumber}
              </h3>
              <button onClick={() => setEvidenceTarget(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Reason: <span className="font-semibold capitalize">{evidenceTarget.reasonCode.replace(/_/g, ' ')}</span>
              {evidenceTarget.reasonDetails ? ` — ${evidenceTarget.reasonDetails}` : ''}
            </p>
            {evidenceTarget.evidence.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-6 text-center">No photos uploaded by customer.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3 max-h-80 overflow-y-auto">
                {evidenceTarget.evidence.map((ev) => (
                  <a key={ev.id} href={ev.imageUrl} target="_blank" rel="noreferrer" className="rounded-xl overflow-hidden border border-slate-200 block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ev.imageUrl} alt="Evidence" className="w-full h-36 object-cover" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mandatory Rejection Reason Modal */}
      {rejectTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setRejectTarget(null)} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" />
          <form onSubmit={handleRejectSubmit} className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Reject Return {rejectTarget.returnNumber}</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Rejection Reason <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                required
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Explain clearly why this return cannot be accepted..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setRejectTarget(null)}>Cancel</Button>
              <Button type="submit" size="sm" loading={busyId === rejectTarget.id}>Confirm Rejection</Button>
            </div>
          </form>
        </div>
      )}

      {/* Inspect & Refund Modal */}
      {inspectTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setInspectTarget(null)} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" />
          <form onSubmit={handleInspectSubmit} className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Inspect Return {inspectTarget.returnNumber}</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Received Item Condition</label>
              <select
                value={inspectionCondition}
                onChange={(e) => setInspectionCondition(e.target.value as ReturnInspectionCondition)}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white"
              >
                <option value="resellable">Resellable (Restocks Inventory)</option>
                <option value="unopened">Unopened / Seal Intact (Restocks Inventory)</option>
                <option value="wrong_item">Wrong Item Returned (Restocks if Policy Allows)</option>
                <option value="damaged">Damaged (Does NOT Restock)</option>
                <option value="defective">Defective (Does NOT Restock)</option>
                <option value="missing_parts">Missing Parts (Does NOT Restock)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Inspection Notes</label>
              <textarea
                rows={2}
                value={inspectionNotes}
                onChange={(e) => setInspectionNotes(e.target.value)}
                placeholder="Notes on item condition..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setInspectTarget(null)}>Cancel</Button>
              <Button type="submit" size="sm" loading={busyId === inspectTarget.id}>
                {inspectTarget.resolutionType === 'refund' ? 'Confirm & Issue Refund' : 'Save Inspection'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Replacement / Exchange Modal */}
      {replaceTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setReplaceTarget(null)} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" />
          <form onSubmit={handleReplaceSubmit} className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Coordinate Replacement • {replaceTarget.returnNumber}</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Courier</label>
              <select
                value={courierCode}
                onChange={(e) => setCourierCode(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white"
              >
                <option value="delhivery">Delhivery</option>
                <option value="bluedart">Blue Dart</option>
                <option value="dtdc">DTDC</option>
                <option value="xpressbees">Xpressbees</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Replacement Dispatch Notes</label>
              <textarea
                rows={2}
                value={replacementNotes}
                onChange={(e) => setReplacementNotes(e.target.value)}
                placeholder="Size/variant replacement tracking or notes..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setReplaceTarget(null)}>Cancel</Button>
              <Button type="submit" size="sm" loading={busyId === replaceTarget.id}>Deduct Stock &amp; Dispatch</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

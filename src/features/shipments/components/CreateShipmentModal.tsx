'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { X, Truck, Package, CalendarClock, Sparkles, AlertCircle } from 'lucide-react';
import Button from '@/components/ui/Button';
import type { SellerOrder } from '@/features/orders/types/order.types';
import { formatOrderDate } from '@/features/orders/utils/order.utils';
import { shipmentApi } from '../services/shipmentApi';
import type {
  CourierRateQuote,
  CreateShipmentPayload,
  Shipment,
} from '../types/shipment.types';

interface CreateShipmentModalProps {
  isOpen: boolean;
  sellerOrder: SellerOrder | null;
  existingShipments?: Shipment[];
  onClose: () => void;
  onCreated: (shipment: Shipment) => void;
}

export const CreateShipmentModal: React.FC<CreateShipmentModalProps> = ({
  isOpen,
  sellerOrder,
  existingShipments = [],
  onClose,
  onCreated,
}) => {
  const [quotes, setQuotes] = useState<CourierRateQuote[]>([]);
  const [loadingQuotes, setLoadingQuotes] = useState(false);
  const [selectedQuoteKey, setSelectedQuoteKey] = useState<string>('');
  const [weightGrams, setWeightGrams] = useState<number>(500);
  const [dimensionsCm, setDimensionsCm] = useState<{
    length: number;
    width: number;
    height: number;
  }>({ length: 20, width: 15, height: 10 });
  const [hasManualSpecsOverride, setHasManualSpecsOverride] = useState(false);
  const [autoSchedulePickup, setAutoSchedulePickup] = useState<boolean>(true);
  const [pickupSlot, setPickupSlot] = useState<string>('10:00 AM - 02:00 PM');
  const [notes, setNotes] = useState<string>('');
  const [splitMode, setSplitMode] = useState<'all' | 'split'>('all');
  const [selectedQuantities, setSelectedQuantities] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remainingByItemId = useMemo(() => {
    const shippedMap = new Map<string, number>();
    const sourceShipments =
      existingShipments.length > 0
        ? existingShipments
        : (sellerOrder?.shipments || []).map((s) => ({
            status: s.status,
            items: s.items || [],
          }));

    for (const shp of sourceShipments) {
      if (shp.status === 'cancelled') continue;
      for (const si of shp.items || []) {
        shippedMap.set(si.orderItemId, (shippedMap.get(si.orderItemId) || 0) + si.quantity);
      }
    }

    const remaining = new Map<string, number>();
    for (const oi of sellerOrder?.items || []) {
      const shipped = shippedMap.get(oi.id) || 0;
      remaining.set(oi.id, Math.max(0, oi.quantity - shipped));
    }
    return remaining;
  }, [sellerOrder, existingShipments]);

  const computeSpecsForQuantities = (qtyById: Record<string, number>) => {
    const items = sellerOrder?.items || [];
    let totalWeightGrams = 0;
    let maxLength = 0;
    let maxWidth = 0;
    let totalHeight = 0;
    let hasAnyDim = false;

    for (const oi of items) {
      const qty = qtyById[oi.id] ?? 0;
      if (qty <= 0) continue;

      const unitGrams =
        oi.productWeightKg && oi.productWeightKg > 0
          ? Math.round(oi.productWeightKg * 1000)
          : 500;
      totalWeightGrams += unitGrams * qty;

      const len = oi.productLengthCm && oi.productLengthCm > 0 ? oi.productLengthCm : 0;
      const wid = oi.productWidthCm && oi.productWidthCm > 0 ? oi.productWidthCm : 0;
      const hgt = oi.productHeightCm && oi.productHeightCm > 0 ? oi.productHeightCm : 0;
      if (len > 0 || wid > 0 || hgt > 0) hasAnyDim = true;

      maxLength = Math.max(maxLength, len || 20);
      maxWidth = Math.max(maxWidth, wid || 15);
      totalHeight += (hgt || 10) * qty;
    }

    return {
      weightGrams: Math.max(100, totalWeightGrams || 500),
      dimensionsCm: hasAnyDim
        ? {
            length: Math.max(1, Math.round(maxLength * 10) / 10),
            width: Math.max(1, Math.round(maxWidth * 10) / 10),
            height: Math.max(1, Math.round(totalHeight * 10) / 10),
          }
        : { length: 20, width: 15, height: 10 },
    };
  };

  useEffect(() => {
    if (!isOpen || !sellerOrder?.id) return;

    const initialQty: Record<string, number> = {};
    for (const oi of sellerOrder.items || []) {
      const rem = remainingByItemId.get(oi.id) ?? oi.quantity;
      if (rem > 0) initialQty[oi.id] = rem;
    }

    const derived = computeSpecsForQuantities(initialQty);

    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setError(null);
      setSplitMode('all');
      setSelectedQuantities(initialQty);
      setHasManualSpecsOverride(false);
      setWeightGrams(derived.weightGrams);
      setDimensionsCm(derived.dimensionsCm);
      setLoadingQuotes(true);
    });

    shipmentApi
      .getRates(sellerOrder.id, derived.weightGrams)
      .then((res) => {
        if (!active) return;
        setQuotes(res);
        setSelectedQuoteKey((prev) =>
          prev || (res.length > 0 ? `${res[0].courierCode}:${res[0].serviceType}` : ''),
        );
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to fetch courier quotes.');
        }
      })
      .finally(() => {
        if (active) setLoadingQuotes(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, sellerOrder?.id, remainingByItemId]);

  useEffect(() => {
    if (!isOpen || !sellerOrder?.id || !hasManualSpecsOverride) return;

    let active = true;
    const timer = setTimeout(() => {
      setLoadingQuotes(true);
      shipmentApi
        .getRates(sellerOrder.id, weightGrams)
        .then((res) => {
          if (active) setQuotes(res);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoadingQuotes(false);
        });
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isOpen, sellerOrder?.id, weightGrams, hasManualSpecsOverride]);

  if (!isOpen || !sellerOrder) return null;

  const orderItems = sellerOrder.items || [];
  const totalRemainingUnits = orderItems.reduce(
    (sum, oi) => sum + (remainingByItemId.get(oi.id) ?? 0),
    0,
  );

  const selectedQuote =
    quotes.find((q) => `${q.courierCode}:${q.serviceType}` === selectedQuoteKey) || quotes[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totalRemainingUnits <= 0) {
      setError('All items in this package are already assigned to active shipments.');
      return;
    }

    const payload: CreateShipmentPayload = {
      sellerOrderId: sellerOrder.id,
      courierCode: selectedQuote?.courierCode || 'delhivery',
      serviceType: selectedQuote?.serviceType || 'surface',
      weightGrams: Math.max(100, Number(weightGrams) || 500),
      dimensionsCm: {
        length: Math.max(1, Number(dimensionsCm.length) || 20),
        width: Math.max(1, Number(dimensionsCm.width) || 15),
        height: Math.max(1, Number(dimensionsCm.height) || 10),
      },
      notes: notes.trim() || undefined,
      autoSchedulePickup,
      pickupSlot: autoSchedulePickup ? pickupSlot : undefined,
    };

    if (splitMode === 'split') {
      const splitItems = Object.entries(selectedQuantities)
        .filter(([, qty]) => qty > 0)
        .map(([orderItemId, quantity]) => ({ orderItemId, quantity }));

      if (splitItems.length === 0) {
        setError('Select at least 1 unit to include in this shipment.');
        return;
      }
      payload.items = splitItems;
    }

    setSubmitting(true);
    setError(null);
    try {
      const created = await shipmentApi.createShipment(payload);
      onCreated(created);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create shipment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <div onClick={submitting ? undefined : onClose} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" />

      <div className="relative z-10 w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center">
              <Truck size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Create Mock Shipment</h3>
              <p className="text-xs text-slate-500 font-mono">
                Package #{sellerOrder.sellerOrderNumber} · {totalRemainingUnits} unit(s) unshipped
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={submitting}
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg cursor-pointer"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Package Allocation Mode */}
          <div className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/50">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <Package size={14} className="text-indigo-500" />
                Items to Include in This Shipment
              </span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setSplitMode('all');
                    if (!hasManualSpecsOverride) {
                      const allQty: Record<string, number> = {};
                      for (const oi of orderItems) {
                        const rem = remainingByItemId.get(oi.id) ?? 0;
                        if (rem > 0) allQty[oi.id] = rem;
                      }
                      const derived = computeSpecsForQuantities(allQty);
                      setWeightGrams(derived.weightGrams);
                      setDimensionsCm(derived.dimensionsCm);
                    }
                  }}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                    splitMode === 'all' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Remaining ({totalRemainingUnits})
                </button>
                <button
                  type="button"
                  onClick={() => setSplitMode('split')}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                    splitMode === 'split' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Split Package
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-200/70 bg-white rounded-lg border border-slate-200">
              {orderItems.map((oi) => {
                const rem = remainingByItemId.get(oi.id) ?? 0;
                const val = selectedQuantities[oi.id] ?? 0;
                return (
                  <div key={oi.id} className="px-3 py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{oi.productName}</p>
                      <p className="text-[11px] text-slate-500">
                        Ordered: {oi.quantity} · Remaining to ship: <strong>{rem}</strong>
                      </p>
                    </div>
                    {splitMode === 'split' ? (
                      <input
                        type="number"
                        min={0}
                        max={rem}
                        disabled={rem === 0}
                        value={val}
                        onChange={(e) => {
                          const next = Math.max(0, Math.min(rem, Number(e.target.value) || 0));
                          const updatedQty = { ...selectedQuantities, [oi.id]: next };
                          setSelectedQuantities(updatedQty);
                          if (!hasManualSpecsOverride) {
                            const derived = computeSpecsForQuantities(updatedQty);
                            setWeightGrams(derived.weightGrams);
                            setDimensionsCm(derived.dimensionsCm);
                          }
                        }}
                        className="w-20 h-8 px-2 rounded-md border border-slate-300 text-center font-semibold text-slate-900"
                      />
                    ) : (
                      <span className="font-bold text-slate-700">×{rem}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Courier Assignment & Simulated Rate Quotes */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <Sparkles size={14} className="text-indigo-500" />
                Assign Simulated Courier Partner
              </label>
              <span className="text-[11px] text-slate-500">
                Auto-calculated from product weight &amp; dimensions
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Weight (g)
                </label>
                <input
                  type="number"
                  min={100}
                  step={50}
                  value={weightGrams}
                  onChange={(e) => {
                    setHasManualSpecsOverride(true);
                    setWeightGrams(Number(e.target.value) || 500);
                  }}
                  className="w-full h-8 px-2 rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Length (cm)
                </label>
                <input
                  type="number"
                  min={1}
                  step="0.5"
                  value={dimensionsCm.length}
                  onChange={(e) => {
                    setHasManualSpecsOverride(true);
                    setDimensionsCm((d) => ({ ...d, length: Number(e.target.value) || 1 }));
                  }}
                  className="w-full h-8 px-2 rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Width (cm)
                </label>
                <input
                  type="number"
                  min={1}
                  step="0.5"
                  value={dimensionsCm.width}
                  onChange={(e) => {
                    setHasManualSpecsOverride(true);
                    setDimensionsCm((d) => ({ ...d, width: Number(e.target.value) || 1 }));
                  }}
                  className="w-full h-8 px-2 rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Height (cm)
                </label>
                <input
                  type="number"
                  min={1}
                  step="0.5"
                  value={dimensionsCm.height}
                  onChange={(e) => {
                    setHasManualSpecsOverride(true);
                    setDimensionsCm((d) => ({ ...d, height: Number(e.target.value) || 1 }));
                  }}
                  className="w-full h-8 px-2 rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-900"
                />
              </div>
            </div>

            {loadingQuotes ? (
              <p className="text-xs text-slate-400">Calculating simulated courier rates & ETAs...</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1">
                {quotes.map((q) => {
                  const key = `${q.courierCode}:${q.serviceType}`;
                  const active = (selectedQuote && `${selectedQuote.courierCode}:${selectedQuote.serviceType}`) === key;
                  return (
                    <button
                      type="button"
                      key={key}
                      onClick={() => setSelectedQuoteKey(key)}
                      className={`text-left rounded-xl border p-3 transition-all cursor-pointer ${
                        active
                          ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">{q.courierName}</span>
                        <span className="text-xs font-extrabold text-indigo-700">₹{q.estimatedChargeInr}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                        <span className="uppercase font-semibold">{q.serviceType.replace(/_/g, ' ')}</span>
                        <span>~{q.estimatedDays} day(s) · {formatOrderDate(q.estimatedDeliveryAt).split(',')[0]}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pickup Scheduling */}
          <div className="rounded-xl border border-slate-200 p-4 space-y-3">
            <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={autoSchedulePickup}
                onChange={(e) => setAutoSchedulePickup(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600"
              />
              <CalendarClock size={15} className="text-indigo-500" />
              <span>Automatically schedule courier pickup & generate pickup token</span>
            </label>

            {autoSchedulePickup && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Pickup Time Window</label>
                <select
                  value={pickupSlot}
                  onChange={(e) => setPickupSlot(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white"
                >
                  <option value="10:00 AM - 02:00 PM">10:00 AM - 02:00 PM (Morning Slot)</option>
                  <option value="02:00 PM - 06:00 PM">02:00 PM - 06:00 PM (Afternoon Slot)</option>
                  <option value="06:00 PM - 09:00 PM">06:00 PM - 09:00 PM (Evening Slot)</option>
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Handling / Dispatch Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Fragile electronics, handle with care"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle size={14} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <Button type="button" size="sm" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              variant="primary"
              loading={submitting}
              disabled={totalRemainingUnits <= 0}
              icon={<Truck size={14} />}
            >
              Generate Shipment & Label
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

'use client';

import React, { useState } from 'react';
import { X, Upload } from 'lucide-react';
import Button from '@/components/ui/Button';
import type {
  AdjustmentMode,
  BulkAdjustItemPayload,
  ProductInventoryItem,
} from '../types/inventory.types';

interface BulkStockUpdateModalProps {
  selectedProducts: ProductInventoryItem[];
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    items: BulkAdjustItemPayload[];
    reason: string;
    notes?: string;
    idempotencyKey: string;
  }) => Promise<void>;
}

interface EditableRow {
  productId: string;
  name: string;
  sku: string | null;
  currentQuantity: number;
  reservedQuantity: number;
  mode: AdjustmentMode;
  value: number;
  lowStockThreshold: number;
}

export const BulkStockUpdateModal: React.FC<BulkStockUpdateModalProps> = ({
  selectedProducts,
  submitting,
  onClose,
  onSubmit,
}) => {
  const [rows, setRows] = useState<EditableRow[]>(() =>
    selectedProducts.map((p) => ({
      productId: p.productId,
      name: p.name,
      sku: p.sku,
      currentQuantity: p.quantity,
      reservedQuantity: p.reservedQuantity,
      mode: 'set',
      value: p.quantity,
      lowStockThreshold: p.lowStockThreshold,
    })),
  );
  const [reason, setReason] = useState('bulk_restock');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleRowChange = (
    idx: number,
    patch: Partial<Pick<EditableRow, 'mode' | 'value' | 'lowStockThreshold'>>,
  ) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      setError('CSV must have a header row (productId,mode,value,lowStockThreshold) and at least one data row.');
      return;
    }

    const parsedMap = new Map<string, { mode: AdjustmentMode; value: number; lowStockThreshold?: number }>();
    for (let i = 1; i < lines.length; i += 1) {
      const cols = lines[i].split(',').map((c) => c.trim());
      if (cols.length < 3) continue;
      const [productId, rawMode, rawValue, rawThreshold] = cols;
      const mode: AdjustmentMode = rawMode === 'delta' ? 'delta' : 'set';
      const value = parseInt(rawValue, 10);
      const lowStockThreshold = rawThreshold ? parseInt(rawThreshold, 10) : undefined;
      if (productId && Number.isInteger(value)) {
        parsedMap.set(productId, { mode, value, lowStockThreshold });
      }
    }

    if (parsedMap.size === 0) {
      setError('No valid rows parsed from CSV.');
      return;
    }

    setRows((prev) =>
      prev.map((row) => {
        const match = parsedMap.get(row.productId) || (row.sku ? parsedMap.get(row.sku) : undefined);
        if (!match) return row;
        return {
          ...row,
          mode: match.mode,
          value: match.value,
          lowStockThreshold: match.lowStockThreshold ?? row.lowStockThreshold,
        };
      }),
    );
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (rows.length === 0) {
      setError('Select at least one product to update.');
      return;
    }

    for (const r of rows) {
      const nextQty = r.mode === 'set' ? r.value : r.currentQuantity + r.value;
      if (!Number.isInteger(r.value) || nextQty < 0) {
        setError(`Invalid stock value for "${r.name}".`);
        return;
      }
      if (nextQty < r.reservedQuantity) {
        setError(`"${r.name}" has ${r.reservedQuantity} reserved unit(s); cannot set stock to ${nextQty}.`);
        return;
      }
    }

    const idempotencyKey = `bulk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    await onSubmit({
      items: rows.map((r) => ({
        productId: r.productId,
        mode: r.mode,
        value: r.value,
        lowStockThreshold: r.lowStockThreshold,
      })),
      reason,
      notes: notes.trim() || undefined,
      idempotencyKey,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50/60 shrink-0">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Bulk Stock Update ({rows.length} Product{rows.length === 1 ? '' : 's'})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Atomic all-or-nothing batch adjustment with idempotency protection
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-5 overflow-y-auto space-y-4 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <Upload size={14} className="text-indigo-600" />
                <span>Optional CSV import (`productId,mode,value,lowStockThreshold`)</span>
              </div>
              <label className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-md hover:bg-slate-100 cursor-pointer">
                Upload CSV
                <input type="file" accept=".csv" onChange={handleCsvUpload} className="hidden" />
              </label>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold">
                  <tr>
                    <th className="px-3 py-2.5">Product</th>
                    <th className="px-3 py-2.5 text-center">Current / Res</th>
                    <th className="px-3 py-2.5">Mode</th>
                    <th className="px-3 py-2.5">Value</th>
                    <th className="px-3 py-2.5">Threshold</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rows.map((r, idx) => (
                    <tr key={r.productId}>
                      <td className="px-3 py-2">
                        <p className="font-semibold text-slate-900 truncate max-w-[200px]">{r.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          {r.sku || r.productId.slice(0, 8)}
                        </p>
                      </td>
                      <td className="px-3 py-2 text-center font-medium text-slate-700">
                        {r.currentQuantity} <span className="text-amber-600">({r.reservedQuantity} res)</span>
                      </td>
                      <td className="px-3 py-2">
                        <select
                          value={r.mode}
                          onChange={(e) =>
                            handleRowChange(idx, { mode: e.target.value as AdjustmentMode })
                          }
                          className="px-2 py-1 border border-slate-300 rounded bg-white"
                        >
                          <option value="set">Set</option>
                          <option value="delta">Delta (+/-)</option>
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          value={r.value}
                          onChange={(e) =>
                            handleRowChange(idx, { value: parseInt(e.target.value || '0', 10) })
                          }
                          className="w-24 px-2 py-1 border border-slate-300 rounded"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          min={0}
                          value={r.lowStockThreshold}
                          onChange={(e) =>
                            handleRowChange(idx, {
                              lowStockThreshold: Math.max(0, parseInt(e.target.value || '0', 10)),
                            })
                          }
                          className="w-20 px-2 py-1 border border-slate-300 rounded"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Batch Reason</label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Batch Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional reference..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs text-rose-600 font-medium bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-200 bg-slate-50 shrink-0">
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || rows.length === 0}>
              {submitting ? 'Updating...' : `Update ${rows.length} Product(s)`}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

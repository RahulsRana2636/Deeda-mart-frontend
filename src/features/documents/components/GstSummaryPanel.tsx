'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { FileSpreadsheet, Receipt, TrendingDown, Calculator } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '@/components/ui/Button';
import { documentApi } from '../services/documentApi';
import type { GstSummaryResponse } from '../types/document.types';

export const GstSummaryPanel: React.FC = () => {
  const [summary, setSummary] = useState<GstSummaryResponse | null>(null);
  const [financialYear, setFinancialYear] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    try {
      const data = await documentApi.getGstSummary(
        financialYear ? { financialYear } : undefined,
      );
      setSummary(data);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Unable to load GST summary.');
    } finally {
      setLoading(false);
    }
  }, [financialYear]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await documentApi.downloadGstSummaryCsv(
        financialYear ? { financialYear } : undefined,
      );
      toast.success('Exported GST summary CSV');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'CSV export failed.');
    } finally {
      setExporting(false);
    }
  };

  const t = summary?.totals;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">GST Tax Summary & GSTR-1 Register</h2>
          <p className="text-xs text-slate-500">
            Net output GST after Section 34 Credit Note adjustments
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={financialYear}
            onChange={(e) => setFinancialYear(e.target.value)}
            className="h-9 px-3 text-xs border border-slate-300 rounded-lg bg-white outline-none cursor-pointer"
          >
            <option value="">All Financial Years</option>
            <option value="2627">FY 2026-27</option>
            <option value="2526">FY 2025-26</option>
          </select>
          {!loading && summary && summary.rows.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              loading={exporting}
              onClick={handleExportCsv}
              icon={<FileSpreadsheet size={14} />}
            >
              Export GST CSV
            </Button>
          )}
        </div>
      </div>

      {loading || !t ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>Net Taxable Supply</span>
              <Receipt size={15} className="text-indigo-600" />
            </div>
            <div className="text-lg font-bold text-slate-900">₹{t.netTaxable.toFixed(2)}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Gross: ₹{t.grossTaxable.toFixed(2)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>CGST + SGST (Intra-State)</span>
              <Calculator size={15} className="text-emerald-600" />
            </div>
            <div className="text-lg font-bold text-slate-900">
              ₹{(t.grossCgst + t.grossSgst).toFixed(2)}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              CGST ₹{t.grossCgst.toFixed(2)} • SGST ₹{t.grossSgst.toFixed(2)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>IGST (Inter-State)</span>
              <Calculator size={15} className="text-sky-600" />
            </div>
            <div className="text-lg font-bold text-slate-900">₹{t.grossIgst.toFixed(2)}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Gross Output Tax: ₹{t.grossTax.toFixed(2)}</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>Net GST Liability</span>
              <TrendingDown size={15} className="text-amber-600" />
            </div>
            <div className="text-lg font-bold text-indigo-700">₹{t.netOutputTax.toFixed(2)}</div>
            <div className="text-[11px] text-amber-700 mt-0.5">
              Credit Notes Reversed: -₹{t.creditNoteTax.toFixed(2)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

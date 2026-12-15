'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck, Wrench, CheckCircle2, AlertTriangle } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { useInventoryStore } from '../store/useInventoryStore';

export const InventoryReconciliationView: React.FC = () => {
  const { reconciliation, runningReconciliation, runReconciliation } = useInventoryStore();

  const handleAudit = async (autoRepair: boolean) => {
    try {
      const res = await runReconciliation({ autoRepair });
      if (res.driftCount === 0) {
        toast.success(`Checked ${res.checkedProducts} products — zero drift detected.`);
      } else if (autoRepair) {
        toast.success(`Repaired ${res.repairedCount} discrepancy(s).`);
      } else {
        toast.warning(`Found ${res.driftCount} inventory discrepancy(s).`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Reconciliation failed');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory Reconciliation"
        description="Verify that products.reserved_quantity matches active reservations and products.quantity matches the movement ledger"
        actions={
          <div className="flex items-center gap-2">
            <Link href="/admin/inventory">
              <Button variant="outline" size="sm" icon={<ArrowLeft size={14} />} className="whitespace-nowrap">
                Back to Inventory
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              icon={<ShieldCheck size={14} />}
              className="whitespace-nowrap"
              disabled={runningReconciliation}
              onClick={() => handleAudit(false)}
            >
              {runningReconciliation ? 'Checking...' : 'Run Audit (Dry Run)'}
            </Button>
            <Button
              size="sm"
              icon={<Wrench size={14} />}
              className="whitespace-nowrap"
              disabled={runningReconciliation}
              onClick={() => handleAudit(true)}
            >
              Audit & Auto-Repair
            </Button>
          </div>
        }
      />

      {!reconciliation ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-3">
          <ShieldCheck size={32} className="mx-auto text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">Ready to Reconcile</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Run a dry-run audit to compare every active product against `inventory_reservations` and
            `inventory_movements`, or run Auto-Repair to reconcile drift atomically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <p className="text-xs text-slate-500 font-medium">Products Audited</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {reconciliation.checkedProducts}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <p className="text-xs text-slate-500 font-medium">Discrepancies Found</p>
              <p
                className={`text-2xl font-bold mt-1 ${
                  reconciliation.driftCount > 0 ? 'text-rose-600' : 'text-emerald-700'
                }`}
              >
                {reconciliation.driftCount}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <p className="text-xs text-slate-500 font-medium">Repaired</p>
              <p className="text-2xl font-bold text-indigo-700 mt-1">
                {reconciliation.repairedCount}
              </p>
            </div>
          </div>

          {reconciliation.discrepancies.length === 0 ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-5 flex items-center gap-3 text-emerald-800 text-sm font-medium">
              <CheckCircle2 size={18} />
              <span>All {reconciliation.checkedProducts} products match the reservation and movement ledgers.</span>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold">
                  <tr>
                    <th className="px-4 py-2.5">Product</th>
                    <th className="px-4 py-2.5 text-center">DB Qty vs Ledger</th>
                    <th className="px-4 py-2.5 text-center">DB Reserved vs Holds</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {reconciliation.discrepancies.map((d) => (
                    <tr key={d.productId}>
                      <td className="px-4 py-2.5 font-semibold text-slate-900">
                        {d.productName}
                        <span className="block text-[10px] text-slate-400 font-mono">
                          {d.productId}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        {d.currentQuantity} vs {d.ledgerQuantity} (drift: {d.quantityDrift})
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        {d.currentReserved} vs {d.expectedReserved} (drift: {d.reservedDrift})
                      </td>
                      <td className="px-4 py-2.5">
                        {d.repaired ? (
                          <Badge variant="success">Repaired</Badge>
                        ) : (
                          <Badge variant="warning">
                            <AlertTriangle size={11} className="mr-1 inline" />
                            Drift Detected
                          </Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

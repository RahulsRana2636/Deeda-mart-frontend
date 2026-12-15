'use client';

import { Suspense } from 'react';
import { AdminFinanceView } from '@/features/finance';

export default function AdminFinancePage() {
  return (
    <Suspense fallback={<div className="text-xs text-slate-500">Loading financial console...</div>}>
      <AdminFinanceView />
    </Suspense>
  );
}

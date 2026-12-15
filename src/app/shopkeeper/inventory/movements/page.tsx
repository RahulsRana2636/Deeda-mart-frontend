'use client';

import React, { Suspense } from 'react';
import { InventoryMovementsView } from '@/features/inventory';

export default function ShopkeeperInventoryMovementsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-xs text-slate-500">Loading ledger...</div>}>
      <InventoryMovementsView />
    </Suspense>
  );
}

'use client';

import React from 'react';
import PageHeader from '@/components/ui/PageHeader';
import { DocumentHistoryView, GstSummaryPanel } from '@/features/documents';

export default function ShopkeeperDocumentsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Invoices, Credit Notes & GST"
        description="View issued seller tax invoices, bills of supply, Section 34 credit notes, and export GST summaries"
        breadcrumbs={[
          { label: 'Seller Portal', href: '/shopkeeper' },
          { label: 'Documents & GST' },
        ]}
      />
      <GstSummaryPanel />
      <DocumentHistoryView roleScope="shopkeeper" />
    </div>
  );
}

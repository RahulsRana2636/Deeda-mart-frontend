'use client';

import React from 'react';
import PageHeader from '@/components/ui/PageHeader';
import { DocumentHistoryView, GstSummaryPanel } from '@/features/documents';

export default function AdminDocumentsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Document & GST Audit Ledger"
        description="Monitor all statutory seller invoices, payment receipts, credit notes, and GST summaries across the marketplace"
        breadcrumbs={[
          { label: 'Admin', href: '/admin' },
          { label: 'Documents & GST' },
        ]}
      />
      <GstSummaryPanel />
      <DocumentHistoryView roleScope="admin" />
    </div>
  );
}

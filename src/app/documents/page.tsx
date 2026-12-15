import { Metadata } from 'next';
import MarketplaceHeader from '@/components/headers/MarketplaceHeader';
import Footer from '@/components/Footer';
import PageHeader from '@/components/ui/PageHeader';
import { DocumentHistoryView } from '@/features/documents';

export const metadata: Metadata = {
  title: 'Invoices & Documents | Deeda-Mart',
  description: 'Download GST tax invoices, payment receipts, order summaries, and credit notes.',
};

export default function CustomerDocumentsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50/50">
      <MarketplaceHeader />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="mb-6">
          <PageHeader
            title="Invoices & Document History"
            description="Access your official GST tax invoices, bills of supply, payment receipts, and refund credit notes"
            breadcrumbs={[
              { label: 'Home', href: '/' },
              { label: 'My Orders', href: '/my-orders' },
              { label: 'Documents' },
            ]}
          />
        </div>
        <DocumentHistoryView roleScope="customer" />
      </main>
      <Footer />
    </div>
  );
}

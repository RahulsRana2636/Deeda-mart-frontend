import { Metadata } from 'next';
import MarketplaceHeader from '@/components/headers/MarketplaceHeader';
import Footer from '@/components/Footer';
import PageHeader from '@/components/ui/PageHeader';
import { CustomerDisputesView } from '@/features/post-purchase';

export const metadata: Metadata = {
  title: 'My Disputes | Deeda-Mart',
  description: 'Manage escalated order, return, and refund disputes.',
};

export default function CustomerDisputesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50/50">
      <MarketplaceHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="mb-6">
          <PageHeader
            title="My Disputes"
            description="Communicate with the resolution team and track admin decisions"
            breadcrumbs={[
              { label: 'Home', href: '/' },
              { label: 'My Orders', href: '/my-orders' },
              { label: 'Disputes' },
            ]}
          />
        </div>
        <CustomerDisputesView />
      </main>
      <Footer />
    </div>
  );
}

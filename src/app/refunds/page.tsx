import { Metadata } from 'next';
import MarketplaceHeader from '@/components/headers/MarketplaceHeader';
import Footer from '@/components/Footer';
import PageHeader from '@/components/ui/PageHeader';
import { CustomerRefundsView } from '@/features/post-purchase';

export const metadata: Metadata = {
  title: 'Refund History | Deeda-Mart',
  description: 'View your refund transactions, statuses, and gateway references.',
};

export default function CustomerRefundsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50/50">
      <MarketplaceHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="mb-6">
          <PageHeader
            title="Refund History"
            description="Track all refunds from cancellations, returns, and dispute resolutions"
            breadcrumbs={[
              { label: 'Home', href: '/' },
              { label: 'My Orders', href: '/my-orders' },
              { label: 'Refunds' },
            ]}
          />
        </div>
        <CustomerRefundsView />
      </main>
      <Footer />
    </div>
  );
}

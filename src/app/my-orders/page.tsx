import { Metadata } from 'next';
import MarketplaceHeader from '@/components/headers/MarketplaceHeader';
import Footer from '@/components/Footer';
import PageHeader from '@/components/ui/PageHeader';
import { OrderHistoryList } from '@/features/orders';

export const metadata: Metadata = {
  title: 'My Orders | Deeda-Mart',
  description: 'View your order history, tracking statuses, and manage deliveries with Deeda-Mart.',
};

export default function MyOrdersPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50/50">
      <MarketplaceHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="mb-6">
          <PageHeader
            title="My Orders"
            description="Track existing orders, view multi-shop packages, and review receipts"
            breadcrumbs={[
              { label: 'Home', href: '/' },
              { label: 'My Orders' },
            ]}
          />
        </div>
        <OrderHistoryList />
      </main>
      <Footer />
    </div>
  );
}

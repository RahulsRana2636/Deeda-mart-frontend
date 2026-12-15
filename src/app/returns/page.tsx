import { Metadata } from 'next';
import MarketplaceHeader from '@/components/headers/MarketplaceHeader';
import Footer from '@/components/Footer';
import PageHeader from '@/components/ui/PageHeader';
import { CustomerReturnsView } from '@/features/post-purchase';

export const metadata: Metadata = {
  title: 'Returns & Exchanges | Deeda-Mart',
  description: 'Track your return requests, exchanges, and reverse pickup status.',
};

export default function CustomerReturnsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50/50">
      <MarketplaceHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="mb-6">
          <PageHeader
            title="Returns & Exchanges"
            description="Track return approvals, reverse pickup timelines, and replacement dispatches"
            breadcrumbs={[
              { label: 'Home', href: '/' },
              { label: 'My Orders', href: '/my-orders' },
              { label: 'Returns' },
            ]}
          />
        </div>
        <CustomerReturnsView />
      </main>
      <Footer />
    </div>
  );
}

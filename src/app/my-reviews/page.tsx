import { Metadata } from 'next';
import MarketplaceHeader from '@/components/headers/MarketplaceHeader';
import Footer from '@/components/Footer';
import PageHeader from '@/components/ui/PageHeader';
import { CustomerMyReviewsView } from '@/features/reviews/components/CustomerMyReviewsView';

export const metadata: Metadata = {
  title: 'My Reviews & Ratings | Deeda-Mart',
  description: 'Review your delivered orders and manage your submitted product and shop reviews.',
};

export default function CustomerMyReviewsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50/50">
      <MarketplaceHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="mb-6">
          <PageHeader
            title="My Reviews & Ratings"
            description="Rate delivered products and shops, or edit your existing reviews."
            breadcrumbs={[
              { label: 'Home', href: '/' },
              { label: 'My Orders', href: '/my-orders' },
              { label: 'My Reviews' },
            ]}
          />
        </div>
        <CustomerMyReviewsView />
      </main>
      <Footer />
    </div>
  );
}

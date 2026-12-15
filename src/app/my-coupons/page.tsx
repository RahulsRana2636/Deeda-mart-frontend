import type { Metadata } from 'next';
import MarketplaceHeader from '@/components/headers/MarketplaceHeader';
import Footer from '@/components/Footer';
import PageHeader from '@/components/ui/PageHeader';
import { CustomerMyCouponsView } from '@/features/coupons';

export const metadata: Metadata = {
  title: 'My Coupons & Offers | Deeda-Mart',
  description: 'View your available promotional coupons, past redemption savings, and expired offers.',
};

export default function MyCouponsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50/50">
      <MarketplaceHeader />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="mb-6">
          <PageHeader
            title="My Coupons & Offers"
            description="Browse available promo codes, track coupon savings on past orders, and check expired deals."
            breadcrumbs={[
              { label: 'Home', href: '/' },
              { label: 'My Coupons' },
            ]}
          />
        </div>
        <CustomerMyCouponsView />
      </main>
      <Footer />
    </div>
  );
}

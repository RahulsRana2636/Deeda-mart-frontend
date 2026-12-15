import type { Metadata } from 'next';
import MarketplaceHeader from '@/components/headers/MarketplaceHeader';
import Footer from '@/components/Footer';
import { WishlistPageView } from '@/features/engagement';

export const metadata: Metadata = {
  title: 'My Wishlist | Deeda-Mart',
  description: 'Saved products, price-drop alerts, and restock notifications.',
};

export default function WishlistPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <MarketplaceHeader />
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <WishlistPageView />
      </main>
      <Footer />
    </div>
  );
}

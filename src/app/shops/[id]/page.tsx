import MarketplaceHeader from '@/components/headers/MarketplaceHeader';
import Footer from '@/components/Footer';
import { ShopProfileView } from '@/features/reviews/components/ShopProfileView';

export default function PublicShopPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <MarketplaceHeader />
      <main className="flex-1 max-w-[1700px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <ShopProfileView />
      </main>
      <Footer />
    </div>
  );
}

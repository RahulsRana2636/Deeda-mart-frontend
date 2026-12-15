import { Metadata } from 'next';
import MarketplaceHeader from '@/components/headers/MarketplaceHeader';
import Footer from '@/components/Footer';
import { OrderDetailsView } from '@/features/orders';

export const metadata: Metadata = {
  title: 'Order Details | Deeda-Mart',
  description: 'View detailed order information, multi-vendor package shipments, and delivery timeline.',
};

interface OrderDetailsPageProps {
  params: Promise<{ orderId: string }>;
}

export default async function OrderDetailsPage({ params }: OrderDetailsPageProps) {
  const { orderId } = await params;
  return (
    <div className="min-h-screen flex flex-col bg-slate-50/50">
      <MarketplaceHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <OrderDetailsView orderId={orderId} />
      </main>
      <Footer />
    </div>
  );
}

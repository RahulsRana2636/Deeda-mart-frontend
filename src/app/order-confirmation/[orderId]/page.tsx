import { Metadata } from 'next';
import MarketplaceHeader from '@/components/headers/MarketplaceHeader';
import Footer from '@/components/Footer';
import { OrderConfirmationView } from '@/features/orders';

export const metadata: Metadata = {
  title: 'Order Placed | Deeda-Mart',
  description: 'Your order has been received and is being prepared.',
};

interface OrderConfirmationPageProps {
  params: Promise<{ orderId: string }>;
}

export default async function OrderConfirmationPage({ params }: OrderConfirmationPageProps) {
  const { orderId } = await params;
  return (
    <div className="min-h-screen flex flex-col bg-slate-50/50">
      <MarketplaceHeader />
      <main className="flex-1">
        <OrderConfirmationView orderId={orderId} />
      </main>
      <Footer />
    </div>
  );
}

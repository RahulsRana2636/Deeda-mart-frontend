import { Suspense } from 'react';
import type { Metadata } from 'next';
import MarketplaceHeader from '@/components/headers/MarketplaceHeader';
import Footer from '@/components/Footer';
import { NotificationHistoryView } from '@/features/notifications';

export const metadata: Metadata = {
  title: 'Notifications | Deeda-Mart',
  description: 'View real-time order, payment, and refund notifications and manage alert preferences.',
};

export default function NotificationsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50/50">
      <MarketplaceHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <Suspense fallback={<div className="text-xs text-slate-500">Loading notifications...</div>}>
          <NotificationHistoryView
            roleScope="customer"
            title="My Notifications"
            description="Real-time updates on your orders, payments, deliveries, and refunds."
            breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Notifications' }]}
          />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

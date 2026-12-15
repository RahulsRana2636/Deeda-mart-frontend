import { Suspense } from 'react';
import type { Metadata } from 'next';
import { NotificationHistoryView } from '@/features/notifications';

export const metadata: Metadata = {
  title: 'Merchant Notifications | Deeda-Mart',
  description: 'Real-time store alerts for incoming orders, cancellations, returns, settlements, and low stock.',
};

export default function ShopkeeperNotificationsPage() {
  return (
    <Suspense fallback={<div className="text-xs text-slate-500">Loading notifications...</div>}>
      <NotificationHistoryView
        roleScope="shopkeeper"
        title="Merchant Notifications"
        description="Stay on top of new orders, cancellations, low-stock alerts, returns, and settlements."
        breadcrumbs={[
          { label: 'Shopkeeper Portal', href: '/shopkeeper' },
          { label: 'Notifications' },
        ]}
      />
    </Suspense>
  );
}

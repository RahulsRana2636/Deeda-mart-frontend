import { Suspense } from 'react';
import type { Metadata } from 'next';
import { NotificationHistoryView } from '@/features/notifications';

export const metadata: Metadata = {
  title: 'Admin Notifications | Deeda-Mart',
  description: 'Platform alerts, shop registrations, payment exceptions, disputes, and email delivery logs.',
};

export default function AdminNotificationsPage() {
  return (
    <Suspense fallback={<div className="text-xs text-slate-500">Loading notifications...</div>}>
      <NotificationHistoryView
        roleScope="admin"
        title="Platform Notification Center"
        description="Monitor shop registrations, payment exceptions, disputes, returns, and broadcast platform alerts."
        breadcrumbs={[
          { label: 'Admin Console', href: '/admin' },
          { label: 'Notifications' },
        ]}
      />
    </Suspense>
  );
}

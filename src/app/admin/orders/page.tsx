import { Metadata } from 'next';
import AdminOrdersView from '@/features/admin/orders/components/AdminOrdersView';

export const metadata: Metadata = {
  title: 'Order Management | Admin | Deeda-Mart',
  description: 'Monitor parent checkout orders, multi-vendor packages, and admin status overrides.',
};

export default function AdminOrdersPage() {
  return <AdminOrdersView />;
}

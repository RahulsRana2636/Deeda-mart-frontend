import type { Metadata } from 'next';
import AdminShopkeepersView from '@/features/admin/shopkeepers/components/AdminShopkeepersView';

export const metadata: Metadata = {
  title: 'Shopkeeper Management | Admin | Deeda-Mart',
  description: 'Manage seller accounts, storefront ownership, GMV, and payout balances.',
};

export default function AdminShopkeepersPage() {
  return <AdminShopkeepersView />;
}

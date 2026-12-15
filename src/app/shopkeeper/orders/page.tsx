import { Metadata } from 'next';
import ShopkeeperOrdersView from '@/features/shopkeeper/orders/components/ShopkeeperOrdersView';

export const metadata: Metadata = {
  title: 'Customer Orders | Merchant Hub | Deeda-Mart',
  description: 'View and fulfill customer order packages for your stores.',
};

export default function ShopkeeperOrdersPage() {
  return <ShopkeeperOrdersView />;
}

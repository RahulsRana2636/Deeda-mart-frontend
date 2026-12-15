import { Metadata } from 'next';
import { ShipmentsDashboardView } from '@/features/shipments/components/ShipmentsDashboardView';

export const metadata: Metadata = {
  title: 'Shipments & Delivery | Merchant Hub | Deeda-Mart',
  description: 'Create shipments, assign couriers, schedule pickups, download PDF labels, and confirm delivery.',
};

export default function ShopkeeperShipmentsPage() {
  return <ShipmentsDashboardView />;
}

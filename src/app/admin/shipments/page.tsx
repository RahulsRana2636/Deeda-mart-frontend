import { Metadata } from 'next';
import { ShipmentsDashboardView } from '@/features/shipments/components/ShipmentsDashboardView';

export const metadata: Metadata = {
  title: 'Shipments & Couriers | Admin | Deeda-Mart',
  description: 'Platform-wide courier assignment, tracking, failed delivery, and Proof of Delivery management.',
};

export default function AdminShipmentsPage() {
  return <ShipmentsDashboardView isAdmin />;
}

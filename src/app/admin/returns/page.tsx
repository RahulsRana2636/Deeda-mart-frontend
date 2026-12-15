import type { Metadata } from 'next';
import AdminReturnsView from '@/features/post-purchase/components/AdminReturnsView';

export const metadata: Metadata = {
  title: 'Returns Management | Admin | Deeda-Mart',
  description: 'Monitor marketplace return requests and apply admin review overrides.',
};

export default function AdminReturnsPage() {
  return <AdminReturnsView />;
}

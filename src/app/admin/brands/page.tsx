import type { Metadata } from 'next';
import AdminBrandsView from '@/features/admin/catalog/components/AdminBrandsView';

export const metadata: Metadata = {
  title: 'Brand Management | Admin | Deeda-Mart',
  description: 'Manage verified brands and brand catalog listings.',
};

export default function AdminBrandsPage() {
  return <AdminBrandsView />;
}

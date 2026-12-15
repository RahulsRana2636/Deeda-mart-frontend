import type { Metadata } from 'next';
import AdminCategoriesView from '@/features/admin/catalog/components/AdminCategoriesView';

export const metadata: Metadata = {
  title: 'Category Management | Admin | Deeda-Mart',
  description: 'Manage marketplace categories, hierarchy, GST slabs, and default commission rates.',
};

export default function AdminCategoriesPage() {
  return <AdminCategoriesView />;
}

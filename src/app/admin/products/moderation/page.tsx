import type { Metadata } from 'next';
import AdminProductModerationView from '@/features/admin/products/components/AdminProductModerationView';

export const metadata: Metadata = {
  title: 'Product Moderation | Admin | Deeda-Mart',
  description: 'Approve, flag, or reject marketplace product listings.',
};

export default function AdminProductModerationPage() {
  return <AdminProductModerationView />;
}

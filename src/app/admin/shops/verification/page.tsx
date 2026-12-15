import type { Metadata } from 'next';
import AdminShopVerificationView from '@/features/admin/shops/components/AdminShopVerificationView';

export const metadata: Metadata = {
  title: 'Shop Verification | Admin | Deeda-Mart',
  description: 'Review merchant KYC, GSTIN, PAN, and approve or suspend storefronts.',
};

export default function AdminShopVerificationPage() {
  return <AdminShopVerificationView />;
}

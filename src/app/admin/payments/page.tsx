import type { Metadata } from 'next';
import AdminPaymentsView from '@/features/admin/payments/components/AdminPaymentsView';

export const metadata: Metadata = {
  title: 'Payment Monitoring | Admin | Deeda-Mart',
  description: 'Monitor marketplace payments, failed attempts, and gateway webhook events.',
};

export default function AdminPaymentsPage() {
  return <AdminPaymentsView />;
}

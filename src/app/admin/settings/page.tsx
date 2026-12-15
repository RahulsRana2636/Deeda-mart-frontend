import type { Metadata } from 'next';
import AdminPlatformSettingsView from '@/features/admin/settings/components/AdminPlatformSettingsView';

export const metadata: Metadata = {
  title: 'Platform Settings | Admin | Deeda-Mart',
  description: 'Manage global marketplace configuration, moderation policies, COD/shipping rules, and feature flags.',
};

export default function AdminSettingsPage() {
  return <AdminPlatformSettingsView />;
}

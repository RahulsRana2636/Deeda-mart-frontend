'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminShopStore, AdminShop } from '@/features/admin/shops/store/useAdminShopStore';
import { useAdminUserStore } from '@/features/admin/users/store/useAdminUserStore';
import AdminFormShell from '@/features/admin/components/AdminFormShell';
import ShopForm from '@/features/admin/shops/components/ShopForm';
import { toast } from 'react-toastify';

export const AdminAddShopView: React.FC = () => {
  const router = useRouter();
  const { createShop, submitting, error, setError, success, setSuccess } = useAdminShopStore();
  const { users, fetchAdminUsers } = useAdminUserStore();
  const [isRedirecting, setIsRedirecting] = React.useState(false);

  useEffect(() => {
    fetchAdminUsers();
  }, [fetchAdminUsers]);

  const handleSubmit = async (data: Partial<AdminShop>) => {
    setError(null);
    await createShop(data);
  };

  React.useEffect(() => {
    if (success && !isRedirecting) {
      toast.success(success);
      setIsRedirecting(true);
      setSuccess(null);
      router.push('/admin/shops');
    }
  }, [success, isRedirecting, router, setSuccess]);

  React.useEffect(() => {
    if (error) {
      toast.error(error);
      setError(null);
    }
  }, [error, setError]);

  const formattedUsers = users.map((u) => ({
    id: u.id,
    name: u.name || 'Unnamed',
    email: u.email || 'No email',
  }));

  return (
    <AdminFormShell
      title="Register New Shop"
      subtitle="Launch a new digital storefront and assign it to a vendor."
      backUrl="/admin/shops"
    >
      <ShopForm 
        users={formattedUsers}
        onSubmit={handleSubmit} 
        submitting={submitting} 
        error={error} 
      />
    </AdminFormShell>
  );
};

export default AdminAddShopView;

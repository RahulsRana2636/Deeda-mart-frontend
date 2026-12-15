'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminWholesalerStore, AdminWholesaler } from '@/features/admin/wholesalers/store/useAdminWholesalerStore';
import { useAdminUserStore } from '@/features/admin/users/store/useAdminUserStore';
import AdminFormShell from '@/features/admin/components/AdminFormShell';
import WholesalerForm from '@/features/admin/wholesalers/components/WholesalerForm';
import { toast } from 'react-toastify';

export const AdminAddWholesalerView: React.FC = () => {
  const router = useRouter();
  const { createWholesaler, submitting, error, setError, success, setSuccess } = useAdminWholesalerStore();
  const { users, fetchAdminUsers } = useAdminUserStore();
  const [isRedirecting, setIsRedirecting] = React.useState(false);

  useEffect(() => {
    fetchAdminUsers();
  }, [fetchAdminUsers]);

  const handleSubmit = async (data: Partial<AdminWholesaler>) => {
    setError(null);
    await createWholesaler(data);
  };

  React.useEffect(() => {
    if (success && !isRedirecting) {
      toast.success(success);
      setIsRedirecting(true);
      setSuccess(null);
      router.push('/admin/wholesalers');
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
      title="Onboard Wholesaler"
      subtitle="Register a new bulk supplier to expand your marketplace catalog."
      backUrl="/admin/wholesalers"
    >
      <WholesalerForm 
        users={formattedUsers}
        onSubmit={handleSubmit} 
        submitting={submitting} 
        error={error} 
      />
    </AdminFormShell>
  );
};

export default AdminAddWholesalerView;

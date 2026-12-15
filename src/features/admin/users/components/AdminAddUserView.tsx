'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useAdminUserStore, AdminUser } from '@/features/admin/users/store/useAdminUserStore';
import AdminFormShell from '@/features/admin/components/AdminFormShell';
import UserForm from '@/features/admin/users/components/UserForm';
import { toast } from 'react-toastify';

export const AdminAddUserView: React.FC = () => {
  const router = useRouter();
  const { createUser, submitting, error, setError, success, setSuccess } = useAdminUserStore();
  const [isRedirecting, setIsRedirecting] = React.useState(false);

  const handleSubmit = async (data: Partial<AdminUser>) => {
    setError(null);
    await createUser(data);
  };

  React.useEffect(() => {
    if (success && !isRedirecting) {
      toast.success(success);
      setIsRedirecting(true);
      setSuccess(null);
      router.push('/admin/users');
    }
  }, [success, isRedirecting, router, setSuccess]);

  React.useEffect(() => {
    if (error) {
      toast.error(error);
      setError(null);
    }
  }, [error, setError]);

  return (
    <AdminFormShell
      title="Create New User"
      subtitle="Establish system access and configure account permissions."
      backUrl="/admin/users"
    >
      <UserForm 
        onSubmit={handleSubmit} 
        submitting={submitting} 
        error={error} 
      />
    </AdminFormShell>
  );
};

export default AdminAddUserView;

'use client';

import React, { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAdminUserStore, AdminUser } from '@/features/admin/users/store/useAdminUserStore';
import AdminFormShell from '@/features/admin/components/AdminFormShell';
import UserForm from '@/features/admin/users/components/UserForm';
import { Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';

export const AdminEditUserView: React.FC = () => {
  const router = useRouter();
  const { id } = useParams();
  const { users, updateUser, fetchAdminUsers, loading, submitting, error, setError, success, setSuccess } = useAdminUserStore();
  const [isRedirecting, setIsRedirecting] = React.useState(false);

  useEffect(() => {
    if (users.length === 0) {
      fetchAdminUsers();
    }
  }, [fetchAdminUsers, users.length]);

  const user = users.find((u) => u.id === id);

  const handleSubmit = async (data: Partial<AdminUser>) => {
    setError(null);
    if (id) {
      await updateUser(id as string, data);
    }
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

  if (loading && users.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <Loader2 className="animate-spin text-blue-500" size={48} strokeWidth={3} />
        <span className="text-gray-400 font-black tracking-widest text-xs">LOADING ACCOUNT DATA...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-gray-800">User not found</h2>
        <button onClick={() => router.push('/admin/users')} className="mt-4 text-blue-600 font-bold">Back to List</button>
      </div>
    );
  }

  const validRoles = ['admin', 'shopkeeper', 'wholesaler', 'user'] as const;
  type UserRoleType = (typeof validRoles)[number];
  const normalizedRole: UserRoleType = validRoles.includes(user.role as UserRoleType)
    ? (user.role as UserRoleType)
    : 'user';

  const formattedUser = {
    ...user,
    name: user.name || '',
    email: user.email || '',
    phone_number: user.phone_number || '',
    role: normalizedRole,
  };

  return (
    <AdminFormShell
      title="Edit Account"
      subtitle="Modify profile details and adjust system-wide permissions."
      backUrl="/admin/users"
    >
      <UserForm 
        initialData={formattedUser} 
        onSubmit={handleSubmit} 
        submitting={submitting} 
        error={error} 
      />
    </AdminFormShell>
  );
};

export default AdminEditUserView;

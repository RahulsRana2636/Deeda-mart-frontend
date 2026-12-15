'use client';

import React, { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAdminWholesalerStore, AdminWholesaler } from '@/features/admin/wholesalers/store/useAdminWholesalerStore';
import { useAdminUserStore } from '@/features/admin/users/store/useAdminUserStore';
import AdminFormShell from '@/features/admin/components/AdminFormShell';
import WholesalerForm from '@/features/admin/wholesalers/components/WholesalerForm';
import { Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';

export const AdminEditWholesalerView: React.FC = () => {
  const router = useRouter();
  const { id } = useParams();
  const { wholesalers, updateWholesaler, fetchAdminWholesalers, loading, submitting, error, setError, success, setSuccess } = useAdminWholesalerStore();
  const { users, fetchAdminUsers } = useAdminUserStore();
  const [isRedirecting, setIsRedirecting] = React.useState(false);

  useEffect(() => {
    if (wholesalers.length === 0) {
      fetchAdminWholesalers();
    }
    fetchAdminUsers();
  }, [fetchAdminWholesalers, fetchAdminUsers, wholesalers.length]);

  const wholesaler = wholesalers.find((w) => w.id === id);

  const handleSubmit = async (data: Partial<AdminWholesaler>) => {
    setError(null);
    if (id) {
      await updateWholesaler(id as string, data);
    }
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

  if (loading && wholesalers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <Loader2 className="animate-spin text-teal-500" size={48} strokeWidth={3} />
        <span className="text-gray-400 font-black tracking-widest text-xs">SYNCHRONIZING SUPPLIER DATA...</span>
      </div>
    );
  }

  if (!wholesaler) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-gray-800">Wholesaler not found</h2>
        <button onClick={() => router.push('/admin/wholesalers')} className="mt-4 text-teal-600 font-bold">Back to List</button>
      </div>
    );
  }

  const formattedUsers = users.map((u) => ({
    id: u.id,
    name: u.name || 'Unnamed',
    email: u.email || 'No email',
  }));

  return (
    <AdminFormShell
      title="Update Partner"
      subtitle="Modify supplier credentials and expand their marketplace presence."
      backUrl="/admin/wholesalers"
    >
      <WholesalerForm 
        initialData={wholesaler} 
        users={formattedUsers}
        onSubmit={handleSubmit} 
        submitting={submitting} 
        error={error} 
      />
    </AdminFormShell>
  );
};

export default AdminEditWholesalerView;

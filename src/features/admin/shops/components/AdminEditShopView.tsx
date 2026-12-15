'use client';

import React, { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAdminShopStore, AdminShop } from '@/features/admin/shops/store/useAdminShopStore';
import { useAdminUserStore } from '@/features/admin/users/store/useAdminUserStore';
import AdminFormShell from '@/features/admin/components/AdminFormShell';
import ShopForm from '@/features/admin/shops/components/ShopForm';
import { Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';

export const AdminEditShopView: React.FC = () => {
  const router = useRouter();
  const { id } = useParams();
  const { shops, updateShop, fetchAdminShops, loading, submitting, error, setError, success, setSuccess } = useAdminShopStore();
  const { users, fetchAdminUsers } = useAdminUserStore();
  const [isRedirecting, setIsRedirecting] = React.useState(false);

  useEffect(() => {
    if (shops.length === 0) {
      fetchAdminShops();
    }
    fetchAdminUsers();
  }, [fetchAdminShops, fetchAdminUsers, shops.length]);

  const shop = shops.find((s) => s.id === id);

  const handleSubmit = async (data: Partial<AdminShop>) => {
    setError(null);
    if (id) {
      await updateShop(id as string, data);
    }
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

  if (loading && shops.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <Loader2 className="animate-spin text-indigo-500" size={48} strokeWidth={3} />
        <span className="text-gray-400 font-black tracking-widest text-xs">COLLECTING STORE DATA...</span>
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-gray-800">Shop not found</h2>
        <button onClick={() => router.push('/admin/shops')} className="mt-4 text-indigo-600 font-bold">Back to List</button>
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
      title="Update Store"
      subtitle="Modify storefront details and ensure business information is accurate."
      backUrl="/admin/shops"
    >
      <ShopForm 
        initialData={shop} 
        users={formattedUsers}
        onSubmit={handleSubmit} 
        submitting={submitting} 
        error={error} 
      />
    </AdminFormShell>
  );
};

export default AdminEditShopView;

'use client';

import React, { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useShopkeeperShopStore, ShopkeeperShop } from '@/features/shopkeeper/shops/store/useShopkeeperShopStore';
import AdminFormShell from '@/features/admin/components/AdminFormShell';
import ShopForm from '@/features/admin/shops/components/ShopForm';
import { Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';

export const ShopkeeperEditShopView: React.FC = () => {
  const router = useRouter();
  const { id } = useParams();
  const {
    shops,
    updateShop,
    fetchShopkeeperShops,
    loading,
    submitting,
    error,
    setError,
    success,
    setSuccess,
  } = useShopkeeperShopStore();
  const [isRedirecting, setIsRedirecting] = React.useState(false);

  useEffect(() => {
    if (shops.length === 0) {
      fetchShopkeeperShops();
    }
  }, [fetchShopkeeperShops, shops.length]);

  const shop = shops.find((s) => s.id === id);

  const handleSubmit = async (data: Partial<ShopkeeperShop>) => {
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
      router.push('/shopkeeper/shops');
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
        <span className="text-gray-400 font-black tracking-widest text-xs">COLLECTING STOREFRONT DATA...</span>
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-gray-800">Storefront not found</h2>
        <button
          onClick={() => router.push('/shopkeeper/shops')}
          className="mt-4 text-indigo-600 font-bold hover:underline"
        >
          Back to Storefronts
        </button>
      </div>
    );
  }

  return (
    <AdminFormShell
      title="Update Storefront Outlet"
      subtitle="Modify your business location, category, banner, and active status."
      backUrl="/shopkeeper/shops"
    >
      <ShopForm
        initialData={shop}
        onSubmit={handleSubmit}
        submitting={submitting}
        error={error}
        users={[]}
        showOwner={false}
      />
    </AdminFormShell>
  );
};

export default ShopkeeperEditShopView;

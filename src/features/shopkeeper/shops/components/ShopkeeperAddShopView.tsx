'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useShopkeeperShopStore, ShopkeeperShop } from '@/features/shopkeeper/shops/store/useShopkeeperShopStore';
import AdminFormShell from '@/features/admin/components/AdminFormShell';
import ShopForm from '@/features/admin/shops/components/ShopForm';
import { toast } from 'react-toastify';

export const ShopkeeperAddShopView: React.FC = () => {
  const router = useRouter();
  const { createShop, submitting, error, setError, success, setSuccess } = useShopkeeperShopStore();

  const handleSubmit = async (data: Partial<ShopkeeperShop>) => {
    setError(null);
    await createShop(data);
  };

  React.useEffect(() => {
    if (success) {
      toast.success(success);
      setSuccess(null);
      router.push('/shopkeeper/shops');
    }
  }, [success, router, setSuccess]);

  React.useEffect(() => {
    if (error) {
      toast.error(error);
      setError(null);
    }
  }, [error, setError]);

  return (
    <AdminFormShell
      title="Register Storefront Outlet"
      subtitle="Register a new retail or online outlet under your merchant account."
      backUrl="/shopkeeper/shops"
    >
      <ShopForm 
        onSubmit={handleSubmit}
        submitting={submitting}
        error={error}
        users={[]} 
        showOwner={false}
      />
    </AdminFormShell>
  );
};

export default ShopkeeperAddShopView;

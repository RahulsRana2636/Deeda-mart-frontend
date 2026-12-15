'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useShopkeeperProductStore, ShopkeeperProduct } from '@/features/shopkeeper/products/store/useShopkeeperProductStore';
import { useShopkeeperShopStore } from '@/features/shopkeeper/shops/store/useShopkeeperShopStore';
import AdminFormShell from '@/features/admin/components/AdminFormShell';
import ProductForm from '@/features/admin/products/components/ProductForm';
import { toast } from 'react-toastify';

export const ShopkeeperAddProductView: React.FC = () => {
  const router = useRouter();
  const { createProduct, submitting, error, setError, success, setSuccess } = useShopkeeperProductStore();
  const { shops, loading: loadingShops, fetchShopkeeperShops } = useShopkeeperShopStore();

  React.useEffect(() => {
    void fetchShopkeeperShops();
  }, [fetchShopkeeperShops]);

  const handleSubmit = async (data: Partial<ShopkeeperProduct> | FormData) => {
    setError(null);
    await createProduct(data);
  };

  React.useEffect(() => {
    if (success) {
      toast.success(success);
      setSuccess(null);
      router.push('/shopkeeper/products');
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
      title="Add New Store Product"
      subtitle="Publish a new product item to your merchant catalog and public marketplace."
      backUrl="/shopkeeper/products"
    >
      <ProductForm 
        onSubmit={handleSubmit}
        submitting={submitting}
        error={error}
        shops={shops}
        isLoadingShops={loadingShops}
      />
    </AdminFormShell>
  );
};

export default ShopkeeperAddProductView;

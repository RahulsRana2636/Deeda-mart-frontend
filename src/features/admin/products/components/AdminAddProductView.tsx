'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useAdminProductStore, AdminProduct } from '@/features/admin/products/store/useAdminProductStore';
import AdminFormShell from '@/features/admin/components/AdminFormShell';
import ProductForm from '@/features/admin/products/components/ProductForm';
import { toast } from 'react-toastify';

export const AdminAddProductView: React.FC = () => {
  const router = useRouter();
  const { createProduct, submitting, error, setError, success, setSuccess } = useAdminProductStore();
  const [isRedirecting, setIsRedirecting] = React.useState(false);

  const handleSubmit = async (data: Partial<AdminProduct> | FormData) => {
    setError(null);
    await createProduct(data);
  };

  React.useEffect(() => {
    if (success && !isRedirecting) {
      toast.success(success);
      setIsRedirecting(true);
      setSuccess(null);
      router.push('/admin/products');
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
      title="Add New Product"
      subtitle="Create a fresh listing for your inventory catalog."
      backUrl="/admin/products"
    >
      <ProductForm 
        onSubmit={handleSubmit} 
        submitting={submitting} 
        error={error} 
      />
    </AdminFormShell>
  );
};

export default AdminAddProductView;

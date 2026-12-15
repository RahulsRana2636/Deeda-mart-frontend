'use client';

import React, { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAdminProductStore, AdminProduct } from '@/features/admin/products/store/useAdminProductStore';
import AdminFormShell from '@/features/admin/components/AdminFormShell';
import ProductForm from '@/features/admin/products/components/ProductForm';
import { Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';

export const AdminEditProductView: React.FC = () => {
  const router = useRouter();
  const { id } = useParams();
  const { products, updateProduct, fetchAdminProducts, loading, submitting, error, setError, success, setSuccess } = useAdminProductStore();
  const [isRedirecting, setIsRedirecting] = React.useState(false);

  useEffect(() => {
    if (products.length === 0) {
      fetchAdminProducts(1, 100);
    }
  }, [fetchAdminProducts, products.length]);

  const product = products.find((p) => p.id === id);

  const handleSubmit = async (data: Partial<AdminProduct> | FormData) => {
    setError(null);
    if (id) {
      await updateProduct(id as string, data);
    }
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

  if (loading && products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <Loader2 className="animate-spin text-blue-500" size={48} strokeWidth={3} />
        <span className="text-gray-400 font-black tracking-widest text-xs">LOADING PRODUCT DATA...</span>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-gray-800">Product not found</h2>
        <button onClick={() => router.push('/admin/products')} className="mt-4 text-blue-600 font-bold">Back to List</button>
      </div>
    );
  }

  return (
    <AdminFormShell
      title="Edit Product"
      subtitle="Update existing product details and synchronize your catalog."
      backUrl="/admin/products"
    >
      <ProductForm 
        initialData={product} 
        onSubmit={handleSubmit} 
        submitting={submitting} 
        error={error} 
      />
    </AdminFormShell>
  );
};

export default AdminEditProductView;

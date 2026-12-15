import React from 'react';
import CartHeader from '@/components/headers/CartHeader';
import Footer from '@/components/Footer';

export const metadata = {
  title: 'My Cart | Deeda-Mart',
  description: 'Review and manage the products in your Deeda-Mart cart.',
};

export default function CartLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 w-full">
      <CartHeader />
      <div className="flex-1">{children}</div>
      <Footer />
    </div>
  );
}

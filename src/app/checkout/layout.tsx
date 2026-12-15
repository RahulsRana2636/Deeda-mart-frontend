import React from 'react';
import CheckoutHeader from '@/components/headers/CheckoutHeader';
import Footer from '@/components/Footer';

export const metadata = {
  title: 'Checkout | Deeda-Mart',
  description: 'Review your cart items, select a delivery address, and place your order securely with Deeda-Mart.',
};

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 w-full">
      <CheckoutHeader />
      <div className="flex-1">{children}</div>
      <Footer />
    </div>
  );
}

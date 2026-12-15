import React from 'react';
import AccountHeader from '@/components/headers/AccountHeader';
import Footer from '@/components/Footer';

export const metadata = {
  title: 'Delivery Addresses | Deeda-Mart',
  description: 'Manage your delivery destinations, pin codes, and default shipping address.',
};

export default function AddressesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50/60 w-full">
      <AccountHeader />
      <div className="flex-1">{children}</div>
      <Footer />
    </div>
  );
}

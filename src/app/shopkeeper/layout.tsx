'use client';

import React, { useState, useEffect } from 'react';
import RoleGuard from '@/components/RoleGuard';
import Sidebar from '@/components/Sidebar';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useShopkeeperOrderStore } from '@/features/shopkeeper/orders';
import { NotificationBell } from '@/features/notifications';
import { ExternalLink, Plus, Package } from 'lucide-react';
import Link from 'next/link';
import { safeString } from '@/lib/data-normalizers';

const ShopkeeperLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuthStore();
  const { pendingCount, hasNewIncomingAlert, pollPendingCount, clearNewIncomingAlert } =
    useShopkeeperOrderStore();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  useEffect(() => {
    if (!user || (user.role !== 'shopkeeper' && user.role !== 'admin')) {
      return;
    }
    void pollPendingCount();
    const timer = setInterval(() => {
      void pollPendingCount();
    }, 30000);
    return () => clearInterval(timer);
  }, [user, pollPendingCount]);

  const userName = safeString(user?.name, 'Merchant');
  const userInitial = (userName.charAt(0) || 'M').toUpperCase();
  const userRole = safeString(user?.role, 'shopkeeper');

  return (
    <RoleGuard allowedRoles={['shopkeeper', 'admin']}>
      <div className="fixed inset-0 overflow-hidden flex flex-row bg-slate-50">
        <Sidebar isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />

        {/* Main Content Column with Fixed Header and Scrollable Page Body */}
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
          {/* Fixed Top Bar */}
          <header className="h-16 bg-white border-b border-slate-200 z-20 flex items-center justify-between px-4 sm:px-6 shadow-xs shrink-0">
            <div></div>

            <div className="flex items-center gap-3">
              <NotificationBell
                roleScope="shopkeeper"
                historyHref="/shopkeeper/notifications"
              />

              <Link
                href="/shopkeeper/orders"
                onClick={clearNewIncomingAlert}
                className={`relative inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md border transition-colors ${
                  pendingCount > 0
                    ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
                title="Incoming shopkeeper orders"
              >
                <Package
                  size={14}
                  className={hasNewIncomingAlert ? 'animate-bounce text-amber-600' : ''}
                />
                <span className="hidden sm:inline">Orders</span>
                {pendingCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-amber-600 text-white text-[10px] font-bold">
                    {pendingCount}
                  </span>
                )}
              </Link>

              <Link
                href="/shopkeeper/products/add"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-md shadow-xs transition-colors"
              >
                <Plus size={14} />
                <span>Add Product</span>
              </Link>

              <Link
                href="/"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md border border-slate-200 transition-colors"
              >
                <ExternalLink size={13} />
                <span>Customer View</span>
              </Link>

              <div className="h-4 w-px bg-slate-200 hidden sm:block"></div>

              {/* Merchant identity */}
              <Link href="/profile" className="flex items-center gap-2.5 pl-1 hover:opacity-90 transition-opacity" title="My Profile">
                {user?.avatar_url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={user.avatar_url}
                    alt={userName}
                    className="w-8 h-8 rounded-full object-cover border border-indigo-200"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-xs border border-indigo-200">
                    {userInitial}
                  </div>
                )}
                <div className="hidden lg:flex flex-col text-left">
                  <span className="text-xs font-bold text-slate-900 leading-none">
                    {userName}
                  </span>
                  <span className="text-[10px] text-slate-500 leading-tight mt-0.5 capitalize">
                    {userRole} Store
                  </span>
                </div>
              </Link>
            </div>
          </header>

          {/* Scrollable Page Body */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1700px] w-full mx-auto overflow-y-auto overflow-x-hidden">
            {children}
          </main>
        </div>
      </div>
    </RoleGuard>
  );
};

export default ShopkeeperLayout;

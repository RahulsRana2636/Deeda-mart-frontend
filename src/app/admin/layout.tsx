'use client';

import React, { useState } from 'react';
import AdminGuard from '@/components/AdminGuard';
import Sidebar from '@/components/Sidebar';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { NotificationBell } from '@/features/notifications';
import { ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { safeString } from '@/lib/data-normalizers';

const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuthStore();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const userName = safeString(user?.name, 'Administrator');
  const userInitial = (userName.charAt(0) || 'A').toUpperCase();

  return (
    <AdminGuard>
      <div className="fixed inset-0 overflow-hidden flex flex-row bg-slate-50">
        <Sidebar isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />

        {/* Main Content Column with Fixed Header and Scrollable Page Body */}
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
          {/* Fixed Top Bar */}
          <header className="h-16 bg-white border-b border-slate-200 z-20 flex items-center justify-between px-4 sm:px-6 shadow-xs shrink-0">
            <div></div>

            <div className="flex items-center gap-3">
              <NotificationBell
                roleScope="admin"
                historyHref="/admin/notifications"
              />

              <Link
                href="/"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md border border-slate-200 transition-colors"
              >
                <ExternalLink size={13} />
                <span>View Marketplace</span>
              </Link>

              <div className="h-4 w-px bg-slate-200 hidden sm:block"></div>

              {/* Admin identity */}
              <Link href="/profile" className="flex items-center gap-2.5 pl-1 hover:opacity-90 transition-opacity" title="My Profile">
                {user?.avatar_url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={user.avatar_url}
                    alt={userName}
                    className="w-8 h-8 rounded-full object-cover border border-indigo-200 shadow-xs"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center text-xs shadow-xs">
                    {userInitial}
                  </div>
                )}
                <div className="hidden lg:flex flex-col text-left">
                  <span className="text-xs font-bold text-slate-900 leading-none">
                    {userName}
                  </span>
                  <span className="text-[10px] text-slate-500 leading-tight mt-0.5">
                    Platform Superadmin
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
    </AdminGuard>
  );
};

export default AdminLayout;

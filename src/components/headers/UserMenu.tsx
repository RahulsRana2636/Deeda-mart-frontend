'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  User as UserIcon,
  ChevronDown,
  LayoutDashboard,
  Store,
  MapPin,
  Package,
  RotateCcw,
  Wallet,
  ShieldAlert,
  Bell,
  FileText,
  Star,
  Heart,
  TicketPercent,
  Flame,
  Coins,
  LogOut,
} from 'lucide-react';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { safeString, normalizeUserRole, formatRoleLabel } from '@/lib/data-normalizers';

export const UserMenu: React.FC = () => {
  const { user, logout, openAuthModal } = useAuthStore();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const userRole = user ? normalizeUserRole(user.role) : null;
  const userName = safeString(user?.name, safeString(user?.email, 'Account'));
  const userInitial = (userName.charAt(0) || 'U').toUpperCase();

  // Close menu when clicking outside or pressing Escape
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleLogout = async () => {
    setIsOpen(false);
    await logout();
  };

  return (
    <div ref={menuRef} className="relative">
      {user ? (
        <button
          suppressHydrationWarning
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-1.5 md:gap-2 p-1.5 pl-2 rounded-lg border border-slate-200 hover:border-slate-300 bg-white transition-colors cursor-pointer text-xs font-medium text-slate-700"
          aria-label="User account menu"
          aria-expanded={isOpen}
        >
          {user.avatar_url ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={user.avatar_url}
              alt={userName}
              className="w-6 h-6 rounded-full object-cover border border-slate-200"
            />
          ) : (
            <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-xs">
              {userInitial}
            </div>
          )}
          <span className="hidden md:inline max-w-[100px] truncate">{userName}</span>
          <ChevronDown size={13} className="text-slate-400" />
        </button>
      ) : (
        <button
          suppressHydrationWarning
          onClick={openAuthModal}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 md:py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors cursor-pointer"
          aria-label="Sign in"
        >
          <UserIcon size={14} />
          <span>Sign In</span>
        </button>
      )}

      {/* Account Dropdown Menu */}
      {isOpen && user && (
        <div
          className="absolute right-0 mt-2 w-56 bg-white rounded-lg border border-slate-200 shadow-lg py-1.5 z-50 text-xs animate-fade-in"
          onMouseLeave={() => setIsOpen(false)}
        >
          <div className="px-3 py-2 border-b border-slate-100">
            <p className="font-semibold text-slate-900 truncate">{userName}</p>
            <p className="text-slate-500 text-[11px] truncate">{safeString(user.email)}</p>
            <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 capitalize">
              {formatRoleLabel(user.role)}
            </span>
          </div>

          {userRole === 'admin' && (
            <Link
              href="/admin"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50 font-medium"
            >
              <LayoutDashboard size={14} className="text-indigo-600" />
              <span>Admin Dashboard</span>
            </Link>
          )}

          {userRole === 'shopkeeper' && (
            <Link
              href="/shopkeeper"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50 font-medium"
            >
              <Store size={14} className="text-indigo-600" />
              <span>Shopkeeper Portal</span>
            </Link>
          )}

          <Link
            href="/profile"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50 font-medium"
          >
            <UserIcon size={14} className="text-indigo-600" />
            <span>My Profile</span>
          </Link>

          <Link
            href="/addresses"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50 font-medium"
          >
            <MapPin size={14} className="text-indigo-600" />
            <span>Saved Addresses</span>
          </Link>

          <Link
            href="/my-orders"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50"
          >
            <Package size={14} className="text-slate-400" />
            <span>My Orders</span>
          </Link>

          <Link
            href="/my-coupons"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50"
          >
            <TicketPercent size={14} className="text-indigo-600" />
            <span>My Coupons</span>
          </Link>

          <Link
            href="/deals"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50"
          >
            <Flame size={14} className="text-rose-600" />
            <span>Live Deals &amp; Offers</span>
          </Link>

          <Link
            href="/rewards"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50"
          >
            <Coins size={14} className="text-amber-600" />
            <span>Rewards &amp; Referrals</span>
          </Link>

          <Link
            href="/wishlist"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50"
          >
            <Heart size={14} className="text-rose-500" />
            <span>My Wishlist</span>
          </Link>

          <Link
            href="/my-reviews"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50"
          >
            <Star size={14} className="text-slate-400" />
            <span>My Reviews</span>
          </Link>

          <Link
            href="/documents"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50"
          >
            <FileText size={14} className="text-slate-400" />
            <span>Invoices &amp; Documents</span>
          </Link>

          <Link
            href="/returns"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw size={14} className="text-slate-400" />
            <span>Returns &amp; Exchanges</span>
          </Link>

          <Link
            href="/refunds"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50"
          >
            <Wallet size={14} className="text-slate-400" />
            <span>Refund History</span>
          </Link>

          <Link
            href="/disputes"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50"
          >
            <ShieldAlert size={14} className="text-slate-400" />
            <span>My Disputes</span>
          </Link>

          <Link
            href="/notifications"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50"
          >
            <Bell size={14} className="text-slate-400" />
            <span>Notifications</span>
          </Link>

          <div className="border-t border-slate-100 my-1" />

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 text-rose-600 hover:bg-rose-50 text-left font-medium transition-colors cursor-pointer"
          >
            <LogOut size={14} />
            <span>Sign Out</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default UserMenu;

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import BrandLogo from './BrandLogo';
import UserMenu from './UserMenu';
import Button from '@/components/ui/Button';
import { NotificationBell } from '@/features/notifications';

export const CartHeader: React.FC = () => {
  return (
    <header className="w-full bg-white border-b border-slate-200 sticky top-0 z-40">
      <div className="max-w-[1700px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3 md:gap-4">
        {/* Brand Logo */}
        <BrandLogo subtitle="Commerce Hub" />

        {/* Right Actions: Continue Shopping & User Menu */}
        <div className="flex items-center gap-3">
          <Link href="/">
            <Button
              variant="outline"
              size="sm"
              icon={<ArrowLeft size={14} />}
            >
              <span className="hidden sm:inline">Continue</span> Shopping
            </Button>
          </Link>
          <NotificationBell roleScope="customer" historyHref="/notifications" />
          <UserMenu />
        </div>
      </div>
    </header>
  );
};

export default CartHeader;

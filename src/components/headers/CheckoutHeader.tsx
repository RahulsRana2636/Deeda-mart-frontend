import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import BrandLogo from './BrandLogo';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';

export const CheckoutHeader: React.FC = () => {
  return (
    <header className="w-full bg-white border-b border-slate-200 sticky top-0 z-40">
      <div className="max-w-[1700px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
        {/* Brand Logo with Secure Checkout Subtitle */}
        <BrandLogo subtitle="Secure Checkout" />

        {/* Center Trust Badge */}
        <div className="flex items-center">
          <Badge variant="success" size="md" dot>
            🔒 100% Encrypted & Secure Checkout
          </Badge>
        </div>

        {/* Right Action: Return to Cart */}
        <div>
          <Link href="/cart">
            <Button variant="ghost" size="sm" icon={<ArrowLeft size={14} />}>
              <span className="hidden sm:inline">Return to</span> Cart
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
};

export default CheckoutHeader;

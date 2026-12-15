'use client';

import React from 'react';
import Link from 'next/link';
import { ShoppingBag, ArrowRight } from 'lucide-react';
import Button from '@/components/ui/Button';

interface OrderEmptyStateProps {
  title?: string;
  description?: string;
  filterActive?: boolean;
  onClearFilter?: () => void;
}

export const OrderEmptyState: React.FC<OrderEmptyStateProps> = ({
  title = 'No Orders Found',
  description = "You haven't placed any orders yet. Discover our latest products and start shopping today!",
  filterActive = false,
  onClearFilter,
}) => {
  return (
    <div className="flex flex-col items-center justify-center text-center p-8 sm:p-12 bg-white rounded-2xl border border-dashed border-slate-200">
      <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-4 shadow-xs">
        <ShoppingBag size={28} />
      </div>

      <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-1.5">{title}</h3>

      <p className="text-xs sm:text-sm text-slate-500 max-w-sm mb-6 leading-relaxed">
        {description}
      </p>

      <div className="flex items-center gap-3">
        {filterActive && onClearFilter && (
          <Button size="sm" variant="outline" onClick={onClearFilter}>
            Clear Filter
          </Button>
        )}
        <Link href="/">
          <Button size="sm" variant="primary" icon={<ArrowRight size={14} />} iconPosition="right">
            Start Shopping
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default OrderEmptyState;

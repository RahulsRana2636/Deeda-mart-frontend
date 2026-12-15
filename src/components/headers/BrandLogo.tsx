import React from 'react';
import Link from 'next/link';
import { Store } from 'lucide-react';

interface BrandLogoProps {
  subtitle?: string;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  subtitle = 'Commerce Hub',
  className = '',
}) => {
  return (
    <Link
      href="/"
      className={`flex items-center gap-2.5 shrink-0 group ${className}`}
      aria-label="DeedaMart Home"
    >
      <div className="w-8 h-8 md:w-9 md:h-9 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold shadow-xs group-hover:bg-indigo-700 transition-colors">
        <Store size={18} />
      </div>
      <div>
        <span className="font-extrabold text-base md:text-lg tracking-tight text-slate-900">
          Deeda<span className="text-indigo-600">Mart</span>
        </span>
        {subtitle && (
          <p className="text-[9px] md:text-[10px] text-slate-500 font-medium -mt-1 tracking-wider uppercase hidden xs:block">
            {subtitle}
          </p>
        )}
      </div>
    </Link>
  );
};

export default BrandLogo;

import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoaderProps {
  label?: string;
}

export const Loader: React.FC<LoaderProps> = ({ label = 'Loading...' }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[300px] gap-2.5 text-slate-500">
      <Loader2 size={28} className="animate-spin text-indigo-600" />
      <span className="text-xs font-medium">{label}</span>
    </div>
  );
};

export default Loader;

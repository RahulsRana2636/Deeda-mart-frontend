import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
  description?: string;
  badge?: string;
}

export const StatsCard: React.FC<StatsCardProps> = ({
  title,
  value,
  icon: Icon,
  change,
  trend = 'neutral',
  description,
  badge,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs transition-shadow hover:shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {title}
        </p>
        <div className="w-8 h-8 rounded-md bg-slate-100 flex items-center justify-center text-slate-700">
          <Icon size={16} />
        </div>
      </div>

      <div className="mt-3 flex items-baseline justify-between">
        <div className="text-2xl font-bold tracking-tight text-slate-900">
          {value}
        </div>
        {change && (
          <span
            className={`inline-flex items-center text-xs font-semibold ${
              trend === 'up'
                ? 'text-emerald-700'
                : trend === 'down'
                ? 'text-rose-700'
                : 'text-slate-600'
            }`}
          >
            {change}
          </span>
        )}
        {badge && (
          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-100">
            {badge}
          </span>
        )}
      </div>

      {description && (
        <p className="mt-1.5 text-xs text-slate-500 line-clamp-1">{description}</p>
      )}
    </div>
  );
};

export default StatsCard;

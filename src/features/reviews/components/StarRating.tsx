'use client';

import React, { useState } from 'react';
import { Star } from 'lucide-react';

interface StarRatingDisplayProps {
  rating: number;
  size?: number;
  className?: string;
}

export const StarRatingDisplay: React.FC<StarRatingDisplayProps> = ({
  rating,
  size = 14,
  className = '',
}) => {
  const safeRating = Math.max(0, Math.min(5, Number(rating) || 0));
  const rounded = Math.round(safeRating * 2) / 2;

  return (
    <div
      className={`inline-flex items-center gap-0.5 ${className}`}
      aria-label={`${safeRating.toFixed(1)} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((starIndex) => {
        const filled = rounded >= starIndex;
        return (
          <Star
            key={starIndex}
            size={size}
            fill={filled ? 'currentColor' : 'none'}
            className={filled ? 'text-amber-400' : 'text-slate-200'}
          />
        );
      })}
    </div>
  );
};

interface StarRatingInputProps {
  value: number;
  onChange: (nextRating: number) => void;
  label?: string;
  size?: number;
  required?: boolean;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
};

export const StarRatingInput: React.FC<StarRatingInputProps> = ({
  value,
  onChange,
  label,
  size = 24,
  required = false,
}) => {
  const [hovered, setHovered] = useState<number>(0);
  const activeValue = hovered || value;

  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-xs font-semibold text-slate-700">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      <div className="flex items-center gap-2">
        <div
          className="inline-flex items-center gap-1"
          onMouseLeave={() => setHovered(0)}
          role="radiogroup"
          aria-label={label || 'Star rating'}
        >
          {[1, 2, 3, 4, 5].map((star) => {
            const isSelected = star <= activeValue;
            return (
              <button
                key={star}
                type="button"
                role="radio"
                aria-checked={value === star}
                aria-label={`${star} star${star > 1 ? 's' : ''}`}
                onMouseEnter={() => setHovered(star)}
                onClick={() => onChange(star)}
                className="p-0.5 rounded transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              >
                <Star
                  size={size}
                  fill={isSelected ? 'currentColor' : 'none'}
                  className={isSelected ? 'text-amber-400' : 'text-slate-300'}
                />
              </button>
            );
          })}
        </div>
        {activeValue > 0 && (
          <span className="text-xs font-semibold text-slate-600">
            {activeValue}/5 — {RATING_LABELS[activeValue]}
          </span>
        )}
      </div>
    </div>
  );
};

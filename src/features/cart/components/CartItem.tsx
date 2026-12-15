
'use client';

import React from 'react';
import { Minus, Plus, Trash2, Loader2, Package } from 'lucide-react';
import { useCartStore } from '../store/useCartStore';
import type { CartItem as CartItemType } from '../types/cart.types';
import { getProductImageUrl, formatPrice } from '@/lib/data-normalizers';
import Badge from '@/components/ui/Badge';

export default function CartItemRow({
  item,
}: {
  item: CartItemType;
}) {
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const updating = useCartStore((s) =>
    s.updatingProductIds.includes(item.product_id),
  );
  const removing = useCartStore((s) =>
    s.removingProductIds.includes(item.product_id),
  );

  const rawProduct = item.product;
  const product = (Array.isArray(rawProduct) ? rawProduct[0] : rawProduct) || {};
  const price = Number(product.price) || 0;
  const discount = Number(product.discount_price) || 0;
  const hasDiscount = discount > 0 && discount < price;
  const currentPrice = hasDiscount ? discount : price;
  const itemTotal = currentPrice * item.quantity;
  const itemRetailTotal = price * item.quantity;
  const busy = updating || removing;

  const imageUrl = getProductImageUrl(product);

  return (
    <article className="flex gap-4 py-4 sm:py-5 first:pt-4 last:pb-4 transition-colors">
      {/* Product Image Thumbnail */}
      <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-lg bg-slate-50 border border-slate-200 overflow-hidden flex items-center justify-center p-1.5">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={product.name || 'Product'}
            className="w-full h-full object-contain"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              const fallback = e.currentTarget.nextElementSibling;
              if (fallback) fallback.classList.remove('hidden');
            }}
          />
        ) : null}
        <div className={`${imageUrl ? 'hidden' : 'flex'} flex-col items-center justify-center text-slate-400`}>
          <Package size={20} strokeWidth={1.5} />
          <span className="text-[9px] font-medium mt-0.5">No image</span>
        </div>
      </div>

      {/* Product Details & Actions */}
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-xs sm:text-sm font-semibold text-slate-900 line-clamp-2 leading-snug">
              {product.name || 'Untitled Product'}
            </h3>

            {/* Remove Action Button */}
            <button
              type="button"
              onClick={() => removeItem(item.product_id)}
              disabled={busy}
              aria-label={`Remove ${product.name || 'item'} from cart`}
              className="text-slate-400 hover:text-rose-600 transition-colors p-1 rounded-md hover:bg-rose-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
            >
              {removing ? (
                <Loader2 size={15} className="animate-spin text-rose-600" />
              ) : (
                <Trash2 size={15} />
              )}
            </button>
          </div>

          {/* Availability Status */}
          {product.availability && (
            <div className="mt-1">
              <Badge
                size="sm"
                variant={product.availability === 'In Stock' ? 'success' : 'danger'}
                dot
              >
                {product.availability}
              </Badge>
            </div>
          )}
        </div>

        {/* Quantity Controls & Line Price */}
        <div className="flex flex-wrap items-end justify-between gap-3 pt-2">
          {/* Quantity Selector */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-white shadow-2xs">
            <button
              type="button"
              aria-label="Decrease quantity"
              disabled={busy || item.quantity <= 1}
              onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
              className="w-8 h-8 flex items-center justify-center text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            >
              <Minus size={13} />
            </button>

            <span
              aria-live="polite"
              className="min-w-9 text-center text-xs sm:text-sm font-semibold text-slate-900 px-1"
            >
              {updating ? (
                <Loader2 size={12} className="animate-spin mx-auto text-indigo-600" />
              ) : (
                item.quantity
              )}
            </span>

            <button
              type="button"
              aria-label="Increase quantity"
              disabled={busy || product.availability === 'Out of Stock'}
              onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
              className="w-8 h-8 flex items-center justify-center text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            >
              <Plus size={13} />
            </button>
          </div>

          {/* Price Breakdown */}
          <div className="text-right">
            <div className="flex items-baseline justify-end gap-1.5">
              <span className="text-sm sm:text-base font-bold text-slate-900">
                ₹{formatPrice(itemTotal)}
              </span>
              {hasDiscount && (
                <span className="text-xs text-slate-400 line-through">
                  ₹{formatPrice(itemRetailTotal)}
                </span>
              )}
            </div>

            {item.quantity > 1 && (
              <p className="text-[11px] text-slate-500">
                ₹{formatPrice(currentPrice)} each
              </p>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

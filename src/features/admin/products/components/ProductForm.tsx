'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import Button from '@/components/ui/Button';
import { MultiProductImageManager } from '@/components/ui/MultiProductImageManager';
import type { ProductImageEntry } from '@/features/cms/types/cms.types';
import { adminMarketplaceApi } from '@/features/admin/services/adminMarketplaceApi';

export interface Product {
  id: string;
  name: string;
  price: number;
  description: string;
  category: string;
  quantity: number;
  image_url?: string | null;
  images?: ProductImageEntry[];
  brand?: string;
  color?: string | string[];
  size?: string | string[];
  weight?: number;
  height?: number;
  width?: number;
  depth?: number;
  discount_price?: number;
  availability?: string;
  hsn_code?: string;
  gst_rate?: number;
  tax_category?: 'taxable' | 'exempt' | 'nil_rated' | 'non_gst';
  is_tax_inclusive?: boolean;
  owner_id?: string;
  shop_id?: string;
}

export type ProductFormPayload = Partial<Product> & Record<string, unknown>;

interface ProductFormProps {
  initialData?: Partial<Product> | null;
  onSubmit: (data: ProductFormPayload) => Promise<void>;
  submitting: boolean;
  error: string | null;
  shops?: { id: string; name: string; is_active?: boolean }[];
  isLoadingShops?: boolean;
}

export const ProductForm: React.FC<ProductFormProps> = ({
  initialData,
  onSubmit,
  submitting,
  error,
  shops,
  isLoadingShops,
}) => {
  const getInitialSingleValue = (val: unknown): string => {
    if (Array.isArray(val)) {
      return String(val[0] || '');
    }
    if (typeof val === 'string') {
      try {
        const parsed = JSON.parse(val);
        if (Array.isArray(parsed)) {
          return String(parsed[0] || '');
        }
        return val;
      } catch {
        return val;
      }
    }
    return '';
  };

  const [localError, setLocalError] = useState<string | null>(null);
  const [dynamicCategories, setDynamicCategories] = useState<string[]>([
    'Electronics',
    'Fashion',
    'Home & Garden',
    'Grocery',
    'Beauty',
    'Automotive',
  ]);
  const [dynamicBrands, setDynamicBrands] = useState<string[]>([]);

  useEffect(() => {
    adminMarketplaceApi
      .listPublicCategories()
      .then((cats) => {
        if (Array.isArray(cats) && cats.length > 0) {
          setDynamicCategories(cats.map((c) => c.name));
        }
      })
      .catch(() => {});
    adminMarketplaceApi
      .listPublicBrands()
      .then((brands) => {
        if (Array.isArray(brands) && brands.length > 0) {
          setDynamicBrands(brands.map((b) => b.name));
        }
      })
      .catch(() => {});
  }, []);

  const [galleryImages, setGalleryImages] = useState<ProductImageEntry[]>(() => {
    if (initialData && Array.isArray(initialData.images) && initialData.images.length > 0) {
      return initialData.images.map((img, idx) => ({
        id: img.id,
        image_url: img.image_url,
        alt_text: img.alt_text || '',
        is_primary: Boolean(img.is_primary),
        sort_order: img.sort_order ?? idx,
      }));
    }
    if (initialData?.image_url && String(initialData.image_url).trim() !== '') {
      return [
        {
          image_url: String(initialData.image_url).trim(),
          alt_text: initialData.name || '',
          is_primary: true,
          sort_order: 0,
        },
      ];
    }
    return [];
  });

  const [formData, setFormData] = useState<Partial<Product>>(() => {
    if (initialData) {
      return {
        ...initialData,
        shop_id: initialData.shop_id || '',
        color: getInitialSingleValue(initialData.color),
        size: getInitialSingleValue(initialData.size),
        availability: initialData.availability || 'In Stock',
      };
    }
    return {
      shop_id: (shops && shops.length === 1 && shops[0].is_active !== false) ? shops[0].id : '',
      name: '',
      price: 0,
      description: '',
      category: '',
      quantity: 10,
      image_url: '',
      brand: '',
      color: '',
      size: '',
      weight: undefined,
      height: undefined,
      width: undefined,
      depth: undefined,
      discount_price: 0,
      availability: 'In Stock',
      hsn_code: '',
      gst_rate: 18,
      tax_category: 'taxable',
      is_tax_inclusive: true,
    };
  });

  React.useEffect(() => {
    if (!formData.shop_id && shops && shops.length === 1 && shops[0].is_active !== false) {
      setFormData((prev) => ({ ...prev, shop_id: shops[0].id }));
    }
  }, [shops, formData.shop_id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    // Frontend validation for storefront assignment
    if (shops !== undefined) {
      if (!formData.shop_id) {
        setLocalError('Please select an assigned storefront / shop for this product.');
        return;
      }
      const matchedShop = shops.find((s) => s.id === formData.shop_id);
      if (!matchedShop) {
        setLocalError('The selected storefront does not belong to your account.');
        return;
      }
      if (matchedShop.is_active === false) {
        setLocalError('The selected storefront is currently inactive. Products can only be assigned to active shops.');
        return;
      }
    }

    // Pricing & stock validations
    const priceNum = formData.price !== undefined ? Number(formData.price) : 0;
    if (priceNum <= 0) {
      setLocalError('Product price must be greater than zero.');
      return;
    }

    if (formData.discount_price !== undefined && formData.discount_price !== null && String(formData.discount_price).trim() !== '') {
      const discountNum = Number(formData.discount_price);
      if (discountNum < 0) {
        setLocalError('Discount price cannot be negative.');
        return;
      }
      if (discountNum > priceNum) {
        setLocalError('Discount price cannot exceed the original price.');
        return;
      }
    }

    const qtyNum = formData.quantity !== undefined ? Number(formData.quantity) : 0;
    if (qtyNum < 0) {
      setLocalError('Stock quantity cannot be negative.');
      return;
    }

    const primaryEntry = galleryImages.find((g) => g.is_primary) || galleryImages[0];
    const resolvedImageUrl = primaryEntry
      ? (primaryEntry.imageDataUri || primaryEntry.image_url || '').trim()
      : typeof formData.image_url === 'string'
        ? formData.image_url.trim()
        : '';

    const colors = typeof formData.color === 'string'
      ? formData.color.split(',').map((c) => c.trim()).filter(Boolean)
      : Array.isArray(formData.color)
      ? formData.color.map((c) => String(c).trim()).filter(Boolean)
      : [];

    const sizes = typeof formData.size === 'string'
      ? formData.size.split(',').map((s) => s.trim()).filter(Boolean)
      : Array.isArray(formData.size)
      ? formData.size.map((s) => String(s).trim()).filter(Boolean)
      : [];

    const payload: ProductFormPayload = {
      ...formData,
      shop_id: formData.shop_id || undefined,
      name: formData.name?.trim(),
      description: formData.description?.trim(),
      category: formData.category?.trim(),
      brand: formData.brand?.trim() || '',
      price: formData.price !== undefined ? Number(formData.price) : 0,
      quantity: formData.quantity !== undefined ? Number(formData.quantity) : 0,
      availability: formData.availability || 'In Stock',
      hsn_code: formData.hsn_code?.trim() || undefined,
      gst_rate: formData.gst_rate !== undefined ? Number(formData.gst_rate) : 0,
      tax_category: formData.tax_category || 'taxable',
      is_tax_inclusive: formData.is_tax_inclusive !== false,
      color: colors,
      size: sizes,
      image_url: resolvedImageUrl ? resolvedImageUrl.trim() : null,
      images: galleryImages,
    };
    delete (payload as Record<string, unknown>).image;

    if (formData.discount_price !== undefined && formData.discount_price !== null && String(formData.discount_price).trim() !== '') {
      payload.discount_price = Number(formData.discount_price);
    }
    if (formData.weight !== undefined && formData.weight !== null && String(formData.weight).trim() !== '') {
      payload.weight = Number(formData.weight);
    }
    if (formData.height !== undefined && formData.height !== null && String(formData.height).trim() !== '') {
      payload.height = Number(formData.height);
    }
    if (formData.width !== undefined && formData.width !== null && String(formData.width).trim() !== '') {
      payload.width = Number(formData.width);
    }
    if (formData.depth !== undefined && formData.depth !== null && String(formData.depth).trim() !== '') {
      payload.depth = Number(formData.depth);
    }

    await onSubmit(payload);
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setLocalError(null);
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'number' ? (value === '' ? undefined : parseFloat(value)) : value,
    }));
  };

  const activeError = localError || error;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {activeError && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-md flex items-start gap-2.5 text-xs font-medium">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <span>{activeError}</span>
        </div>
      )}

      {/* Section 1: Basic Information */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 pb-2 border-b border-slate-200">
          General Product Information
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {shops !== undefined && (
            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Assigned Storefront / Shop <span className="text-rose-500">*</span>
              </label>
              {isLoadingShops ? (
                <div className="h-9 px-3 flex items-center text-xs text-slate-400 bg-slate-50 border border-slate-200 rounded-md">
                  Loading storefronts...
                </div>
              ) : shops.length === 0 ? (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-800 flex items-center justify-between">
                  <span>You do not have any storefronts yet. Please create a storefront first before adding products.</span>
                  <a
                    href="/shopkeeper/shops/create"
                    className="font-semibold text-indigo-600 hover:text-indigo-800 underline ml-2 shrink-0"
                  >
                    Create Storefront
                  </a>
                </div>
              ) : (
                <select
                  name="shop_id"
                  required
                  className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all cursor-pointer font-medium text-slate-800"
                  value={formData.shop_id || ''}
                  onChange={handleChange}
                >
                  <option value="">Select an assigned storefront...</option>
                  {shops.map((s) => (
                    <option key={s.id} value={s.id} disabled={s.is_active === false}>
                      {s.name} {s.is_active === false ? '(Inactive)' : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          <div className="space-y-1.5 md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">
              Product Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              name="name"
              required
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
              placeholder="e.g. Wireless Noise-Cancelling Headphones Pro"
              value={formData.name || ''}
              onChange={handleChange}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Vertical Category <span className="text-rose-500">*</span>
            </label>
            <select
              name="category"
              required
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all cursor-pointer"
              value={formData.category || ''}
              onChange={handleChange}
            >
              <option value="">Select category...</option>
              {Array.from(
                new Set([
                  ...dynamicCategories,
                  ...(formData.category ? [formData.category] : []),
                ]),
              ).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">Brand Name</label>
            <input
              type="text"
              name="brand"
              list="catalog-brands-datalist"
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
              placeholder="e.g. Apple, Sony, Nike"
              value={formData.brand || ''}
              onChange={handleChange}
            />
            {dynamicBrands.length > 0 && (
              <datalist id="catalog-brands-datalist">
                {dynamicBrands.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-700">
            Product Description <span className="text-rose-500">*</span>
          </label>
          <textarea
            name="description"
            required
            rows={3}
            className="w-full p-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all resize-none"
            placeholder="Detailed overview of technical specifications, materials, and features..."
            value={formData.description || ''}
            onChange={handleChange}
          />
        </div>
      </div>

      {/* Section 2: Pricing & Stock */}
      <div className="space-y-4 pt-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 pb-2 border-b border-slate-200">
          Pricing & Inventory
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Retail Price (₹) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              name="price"
              required
              step="0.01"
              min="0"
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
              placeholder="0.00"
              value={formData.price !== undefined ? formData.price : ''}
              onChange={handleChange}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Discounted Price (₹)
            </label>
            <input
              type="number"
              name="discount_price"
              step="0.01"
              min="0"
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
              placeholder="0.00"
              value={formData.discount_price !== undefined ? formData.discount_price : ''}
              onChange={handleChange}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Stock Quantity <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              name="quantity"
              required
              min="0"
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
              placeholder="100"
              value={formData.quantity !== undefined ? formData.quantity : 0}
              onChange={handleChange}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Availability Status <span className="text-rose-500">*</span>
            </label>
            <select
              name="availability"
              required
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all cursor-pointer font-medium text-slate-800"
              value={formData.availability || 'In Stock'}
              onChange={handleChange}
            >
              <option value="In Stock">In Stock (Available)</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>
          </div>
        </div>

        {/* GST & HSN Tax Configuration */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              HSN Code (4–8 digits)
            </label>
            <input
              type="text"
              name="hsn_code"
              maxLength={8}
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md font-mono focus:border-indigo-600 outline-none"
              placeholder="e.g. 851830"
              value={formData.hsn_code || ''}
              onChange={handleChange}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              GST Rate Slab (%)
            </label>
            <select
              name="gst_rate"
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 outline-none cursor-pointer"
              value={formData.gst_rate ?? 0}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, gst_rate: Number(e.target.value) }))
              }
            >
              <option value={0}>0% (Nil / Exempt)</option>
              <option value={0.25}>0.25%</option>
              <option value={3}>3% (Gold/Jewellery)</option>
              <option value={5}>5%</option>
              <option value={12}>12%</option>
              <option value={18}>18% (Standard)</option>
              <option value={28}>28%</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Tax Category
            </label>
            <select
              name="tax_category"
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 outline-none cursor-pointer"
              value={formData.tax_category || 'taxable'}
              onChange={handleChange}
            >
              <option value="taxable">Taxable</option>
              <option value="exempt">Exempt</option>
              <option value="nil_rated">Nil Rated</option>
              <option value="non_gst">Non-GST</option>
            </select>
          </div>

          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_tax_inclusive !== false}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, is_tax_inclusive: e.target.checked }))
                }
                className="w-4 h-4 rounded border-slate-300 text-indigo-600"
              />
              Price Includes GST (MRP)
            </label>
          </div>
        </div>
      </div>

      {/* Section 3: Variants & Dimensions */}
      <div className="space-y-4 pt-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 pb-2 border-b border-slate-200">
          Color Variants, Sizes & Dimensions
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5 sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">
              Color Variants <span className="text-slate-400 font-normal">(Comma-separated, e.g. Black, Silver, Navy Blue)</span>
            </label>
            <input
              type="text"
              name="color"
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 outline-none"
              placeholder="e.g. Midnight Black, Pearl White, Space Gray"
              value={Array.isArray(formData.color) ? formData.color.join(', ') : (formData.color || '')}
              onChange={handleChange}
            />
            {Boolean(formData.color) && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(typeof formData.color === 'string'
                  ? formData.color.split(',').map((c) => c.trim()).filter(Boolean)
                  : Array.isArray(formData.color) ? formData.color : []
                ).map((c, i) => (
                  <span key={i} className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                    {c}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">Size</label>
            <input
              type="text"
              name="size"
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 outline-none"
              placeholder="e.g. M, XL, 42"
              value={formData.size || ''}
              onChange={handleChange}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">Weight (kg)</label>
            <input
              type="number"
              step="0.01"
              name="weight"
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 outline-none"
              placeholder="0.5"
              value={formData.weight !== undefined && formData.weight !== null ? formData.weight : ''}
              onChange={handleChange}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">Dimensions (cm)</label>
            <div className="grid grid-cols-3 gap-1">
              <input
                type="number"
                name="height"
                placeholder="H"
                className="h-9 px-1 text-center text-xs border border-slate-300 rounded-md"
                value={formData.height !== undefined && formData.height !== null ? formData.height : ''}
                onChange={handleChange}
              />
              <input
                type="number"
                name="width"
                placeholder="W"
                className="h-9 px-1 text-center text-xs border border-slate-300 rounded-md"
                value={formData.width !== undefined && formData.width !== null ? formData.width : ''}
                onChange={handleChange}
              />
              <input
                type="number"
                name="depth"
                placeholder="D"
                className="h-9 px-1 text-center text-xs border border-slate-300 rounded-md"
                value={formData.depth !== undefined && formData.depth !== null ? formData.depth : ''}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Section 4: Product Images */}
      <div className="space-y-3 pt-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 pb-2 border-b border-slate-200">
          Product Photography &amp; Media
        </h3>

        <MultiProductImageManager
          images={galleryImages}
          onChange={setGalleryImages}
          maxImages={10}
        />
      </div>

      {/* Action Footer */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
        <button
          type="button"
          onClick={() => window.history.back()}
          className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <Button
          type="submit"
          variant="primary"
          size="md"
          loading={submitting}
        >
          {formData.id ? 'Save Product Changes' : 'Publish to Marketplace'}
        </Button>
      </div>
    </form>
  );
};

export default ProductForm;

export type MediaEntityType =
  | 'product'
  | 'shop'
  | 'user'
  | 'review'
  | 'return'
  | 'category'
  | 'brand'
  | 'cms_banner'
  | 'cms_page'
  | 'promotion'
  | 'wholesaler'
  | 'unassigned';

export interface MediaAssetItem {
  id: string;
  publicId: string | null;
  secureUrl: string;
  assetId: string | null;
  provider: 'cloudinary' | 'external' | 'mock_fallback';
  folder: string;
  resourceType: string;
  format: string | null;
  width: number | null;
  height: number | null;
  bytes: number | null;
  altText: string | null;
  entityType: MediaEntityType;
  entityId: string | null;
  slot: string | null;
  uploadedBy: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductImageEntry {
  id?: string;
  image_url?: string;
  imageDataUri?: string;
  public_id?: string | null;
  alt_text?: string | null;
  is_primary?: boolean;
  sort_order?: number;
}

export interface ShopGalleryImageEntry {
  id?: string;
  image_url?: string;
  imageDataUri?: string;
  public_id?: string | null;
  alt_text?: string | null;
  caption?: string | null;
  sort_order?: number;
}

export type CmsBannerPlacement =
  | 'homepage_hero'
  | 'homepage_secondary'
  | 'homepage_strip'
  | 'promotional_banner'
  | 'deals_banner'
  | 'category_banner';

export type CmsBannerTheme = 'indigo' | 'dark' | 'light' | 'amber' | 'emerald' | 'rose';
export type CmsPageType = 'legal' | 'policy' | 'static';
export type CmsFaqCategory =
  | 'general'
  | 'orders'
  | 'shipping'
  | 'returns'
  | 'payments'
  | 'sellers'
  | 'account';

export interface CmsBanner {
  id: string;
  title: string;
  subtitle: string | null;
  badgeText: string | null;
  placement: CmsBannerPlacement;
  desktopImageUrl: string | null;
  desktopPublicId: string | null;
  mobileImageUrl: string | null;
  mobilePublicId: string | null;
  imageAltText: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  targetType: 'url' | 'category' | 'shop' | 'promotion' | 'deals';
  targetRefId: string | null;
  themeVariant: CmsBannerTheme;
  textAlignment: 'left' | 'center' | 'right';
  sortOrder: number;
  startsAt: string;
  expiresAt: string | null;
  isActive: boolean;
  clickCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CmsFeaturedCategory {
  id: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  categoryImageUrl: string | null;
  customTitle: string | null;
  subtitle: string | null;
  badgeText: string | null;
  coverImageUrl: string | null;
  coverPublicId: string | null;
  imageAltText: string | null;
  accentColor: string | null;
  sortOrder: number;
  startsAt: string;
  expiresAt: string | null;
  isActive: boolean;
  productsCount?: number;
}

export interface CmsFeaturedShop {
  id: string;
  shopId: string;
  shopName: string;
  shopLocation: string | null;
  shopCategory: string | null;
  shopLogoUrl: string | null;
  shopBannerUrl: string | null;
  shopAverageRating: number;
  shopReviewCount: number;
  shopVerificationStatus: string;
  shopIsActive: boolean;
  headline: string | null;
  badgeText: string | null;
  coverImageUrl: string | null;
  coverPublicId: string | null;
  imageAltText: string | null;
  sortOrder: number;
  startsAt: string;
  expiresAt: string | null;
  isActive: boolean;
}

export interface CmsPage {
  id: string;
  slug: string;
  title: string;
  pageType: CmsPageType;
  summary: string | null;
  content: string;
  heroImageUrl: string | null;
  heroPublicId: string | null;
  heroAltText: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  isSystemPage: boolean;
  isPublished: boolean;
  version: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CmsPageRevision {
  id: string;
  pageId: string;
  version: number;
  title: string;
  content: string;
  changeNote: string | null;
  editedBy: string | null;
  createdAt: string;
}

export interface CmsFaq {
  id: string;
  category: CmsFaqCategory;
  question: string;
  answer: string;
  sortOrder: number;
  isFeatured: boolean;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CmsHomepagePayload {
  heroBanners: CmsBanner[];
  secondaryBanners: CmsBanner[];
  promotionalBanners: CmsBanner[];
  stripBanners: CmsBanner[];
  featuredCategories: CmsFeaturedCategory[];
  featuredShops: CmsFeaturedShop[];
  featuredFaqs: CmsFaq[];
}

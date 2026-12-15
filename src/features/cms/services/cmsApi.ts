import api from '@/lib/api-client';
import type {
  CmsBanner,
  CmsFaq,
  CmsFeaturedCategory,
  CmsFeaturedShop,
  CmsHomepagePayload,
  CmsPage,
  CmsPageRevision,
  MediaAssetItem,
} from '../types/cms.types';

export const cmsApi = {
  // Public Storefront CMS
  async getHomepageContent(): Promise<CmsHomepagePayload> {
    const res = await api.get<{ data: CmsHomepagePayload }>('/api/cms/homepage');
    return res.data.data;
  },

  async trackBannerClick(id: string): Promise<void> {
    await api.post(`/api/cms/banners/${encodeURIComponent(id)}/click`).catch(() => {});
  },

  async listPublicPages(pageType?: string): Promise<CmsPage[]> {
    const res = await api.get<{ pages: CmsPage[] }>('/api/cms/pages', {
      params: pageType ? { pageType } : undefined,
    });
    return res.data.pages || [];
  },

  async getPublicPageBySlug(slug: string): Promise<CmsPage> {
    const res = await api.get<{ page: CmsPage }>(`/api/cms/pages/${encodeURIComponent(slug)}`);
    return res.data.page;
  },

  async listPublicFaqs(params?: { category?: string; q?: string }): Promise<CmsFaq[]> {
    const res = await api.get<{ faqs: CmsFaq[] }>('/api/cms/faqs', { params });
    return res.data.faqs || [];
  },

  // Admin CMS - Banners
  async listAdminBanners(placement?: string): Promise<CmsBanner[]> {
    const res = await api.get<{ banners: CmsBanner[] }>('/api/cms/admin/banners', {
      params: placement && placement !== 'all' ? { placement } : undefined,
    });
    return res.data.banners || [];
  },

  async createBanner(payload: Partial<CmsBanner>): Promise<CmsBanner> {
    const res = await api.post<{ banner: CmsBanner }>('/api/cms/admin/banners', payload);
    return res.data.banner;
  },

  async updateBanner(id: string, payload: Partial<CmsBanner>): Promise<CmsBanner> {
    const res = await api.put<{ banner: CmsBanner }>(
      `/api/cms/admin/banners/${encodeURIComponent(id)}`,
      payload,
    );
    return res.data.banner;
  },

  async deleteBanner(id: string): Promise<void> {
    await api.delete(`/api/cms/admin/banners/${encodeURIComponent(id)}`);
  },

  // Admin CMS - Featured Categories
  async listAdminFeaturedCategories(): Promise<CmsFeaturedCategory[]> {
    const res = await api.get<{ categories: CmsFeaturedCategory[] }>(
      '/api/cms/admin/featured-categories',
    );
    return res.data.categories || [];
  },

  async createFeaturedCategory(payload: Partial<CmsFeaturedCategory>): Promise<CmsFeaturedCategory> {
    const res = await api.post<{ category: CmsFeaturedCategory }>(
      '/api/cms/admin/featured-categories',
      payload,
    );
    return res.data.category;
  },

  async updateFeaturedCategory(
    id: string,
    payload: Partial<CmsFeaturedCategory>,
  ): Promise<CmsFeaturedCategory> {
    const res = await api.put<{ category: CmsFeaturedCategory }>(
      `/api/cms/admin/featured-categories/${encodeURIComponent(id)}`,
      payload,
    );
    return res.data.category;
  },

  async deleteFeaturedCategory(id: string): Promise<void> {
    await api.delete(`/api/cms/admin/featured-categories/${encodeURIComponent(id)}`);
  },

  // Admin CMS - Featured Shops
  async listAdminFeaturedShops(): Promise<CmsFeaturedShop[]> {
    const res = await api.get<{ shops: CmsFeaturedShop[] }>('/api/cms/admin/featured-shops');
    return res.data.shops || [];
  },

  async createFeaturedShop(payload: Partial<CmsFeaturedShop>): Promise<CmsFeaturedShop> {
    const res = await api.post<{ shop: CmsFeaturedShop }>(
      '/api/cms/admin/featured-shops',
      payload,
    );
    return res.data.shop;
  },

  async updateFeaturedShop(id: string, payload: Partial<CmsFeaturedShop>): Promise<CmsFeaturedShop> {
    const res = await api.put<{ shop: CmsFeaturedShop }>(
      `/api/cms/admin/featured-shops/${encodeURIComponent(id)}`,
      payload,
    );
    return res.data.shop;
  },

  async deleteFeaturedShop(id: string): Promise<void> {
    await api.delete(`/api/cms/admin/featured-shops/${encodeURIComponent(id)}`);
  },

  // Admin CMS - Pages
  async listAdminPages(): Promise<CmsPage[]> {
    const res = await api.get<{ pages: CmsPage[] }>('/api/cms/admin/pages');
    return res.data.pages || [];
  },

  async getPageRevisions(id: string): Promise<CmsPageRevision[]> {
    const res = await api.get<{ revisions: CmsPageRevision[] }>(
      `/api/cms/admin/pages/${encodeURIComponent(id)}/revisions`,
    );
    return res.data.revisions || [];
  },

  async createPage(payload: Partial<CmsPage>): Promise<CmsPage> {
    const res = await api.post<{ page: CmsPage }>('/api/cms/admin/pages', payload);
    return res.data.page;
  },

  async updatePage(
    id: string,
    payload: Partial<CmsPage> & { changeNote?: string },
  ): Promise<CmsPage> {
    const res = await api.put<{ page: CmsPage }>(
      `/api/cms/admin/pages/${encodeURIComponent(id)}`,
      payload,
    );
    return res.data.page;
  },

  async deletePage(id: string): Promise<void> {
    await api.delete(`/api/cms/admin/pages/${encodeURIComponent(id)}`);
  },

  // Admin CMS - FAQs
  async listAdminFaqs(): Promise<CmsFaq[]> {
    const res = await api.get<{ faqs: CmsFaq[] }>('/api/cms/admin/faqs');
    return res.data.faqs || [];
  },

  async createFaq(payload: Partial<CmsFaq>): Promise<CmsFaq> {
    const res = await api.post<{ faq: CmsFaq }>('/api/cms/admin/faqs', payload);
    return res.data.faq;
  },

  async updateFaq(id: string, payload: Partial<CmsFaq>): Promise<CmsFaq> {
    const res = await api.put<{ faq: CmsFaq }>(
      `/api/cms/admin/faqs/${encodeURIComponent(id)}`,
      payload,
    );
    return res.data.faq;
  },

  async deleteFaq(id: string): Promise<void> {
    await api.delete(`/api/cms/admin/faqs/${encodeURIComponent(id)}`);
  },

  // Media Library & Upload API
  async uploadMediaAsset(payload: {
    imageDataUri?: string;
    imageUrl?: string;
    folder?: string;
    altText?: string | null;
    entityType?: string;
    entityId?: string | null;
    slot?: string | null;
  }): Promise<{ asset: MediaAssetItem; deliveryUrls: Record<string, string> }> {
    const res = await api.post<{
      data: MediaAssetItem;
      deliveryUrls: Record<string, string>;
    }>('/api/media/upload', payload);
    return { asset: res.data.data, deliveryUrls: res.data.deliveryUrls };
  },

  async listAdminMediaAssets(params?: {
    folder?: string;
    entityType?: string;
    provider?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    items: MediaAssetItem[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    summary: {
      totalAssets: number;
      totalBytes: number;
      byEntityType: Record<string, number>;
      byProvider: Record<string, number>;
    };
  }> {
    const res = await api.get('/api/media/admin/assets', { params });
    return res.data;
  },

  async updateMediaMetadata(id: string, payload: { altText?: string | null }): Promise<MediaAssetItem> {
    const res = await api.patch<{ data: MediaAssetItem }>(
      `/api/media/${encodeURIComponent(id)}`,
      payload,
    );
    return res.data.data;
  },

  async deleteMediaAsset(id: string): Promise<void> {
    await api.delete(`/api/media/${encodeURIComponent(id)}`);
  },
};

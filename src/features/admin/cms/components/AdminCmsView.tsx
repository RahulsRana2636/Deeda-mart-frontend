'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  FileText,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  Store,
  Tags,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import ImageUploadField from '@/components/ui/ImageUploadField';
import OptimizedImage from '@/components/ui/OptimizedImage';
import api, { getApiErrorMessage } from '@/lib/api-client';
import { adminMarketplaceApi } from '@/features/admin/services/adminMarketplaceApi';
import type { CategoryItem } from '@/features/admin/types/adminMarketplace.types';
import {
  cmsApi,
  SafeMarkdownRenderer,
  type CmsBanner,
  type CmsBannerPlacement,
  type CmsBannerTheme,
  type CmsFaq,
  type CmsFaqCategory,
  type CmsFeaturedCategory,
  type CmsFeaturedShop,
  type CmsPage,
  type CmsPageRevision,
  type CmsPageType,
} from '@/features/cms';

type CmsTab = 'banners' | 'categories' | 'shops' | 'pages' | 'faqs';

const PLACEMENT_LABELS: Record<CmsBannerPlacement, string> = {
  homepage_hero: 'Homepage Hero',
  homepage_secondary: 'Homepage Secondary',
  homepage_strip: 'Homepage Strip',
  promotional_banner: 'Promotional Banner',
  deals_banner: 'Deals Banner',
  category_banner: 'Category Banner',
};

export const AdminCmsView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<CmsTab>('banners');
  const [loading, setLoading] = useState(true);

  const [banners, setBanners] = useState<CmsBanner[]>([]);
  const [featuredCategories, setFeaturedCategories] = useState<CmsFeaturedCategory[]>([]);
  const [featuredShops, setFeaturedShops] = useState<CmsFeaturedShop[]>([]);
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [faqs, setFaqs] = useState<CmsFaq[]>([]);

  const [allCategories, setAllCategories] = useState<CategoryItem[]>([]);
  const [allShops, setAllShops] = useState<Array<{ id: string; name: string; verification_status?: string; is_active?: boolean }>>([]);

  // Banner modal state
  const [bannerModal, setBannerModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState<CmsBanner | null>(null);
  const [bannerForm, setBannerForm] = useState<{
    title: string;
    subtitle: string;
    badgeText: string;
    placement: CmsBannerPlacement;
    desktopImageUrl: string;
    mobileImageUrl: string;
    imageAltText: string;
    ctaLabel: string;
    ctaUrl: string;
    themeVariant: CmsBannerTheme;
    sortOrder: string;
    isActive: boolean;
  }>({
    title: '',
    subtitle: '',
    badgeText: '',
    placement: 'homepage_hero',
    desktopImageUrl: '',
    mobileImageUrl: '',
    imageAltText: '',
    ctaLabel: 'Explore Now',
    ctaUrl: '/deals',
    themeVariant: 'indigo',
    sortOrder: '1',
    isActive: true,
  });

  // Featured Category modal
  const [catModal, setCatModal] = useState(false);
  const [editingFeatCat, setEditingFeatCat] = useState<CmsFeaturedCategory | null>(null);
  const [catForm, setCatForm] = useState({
    categoryId: '',
    customTitle: '',
    subtitle: '',
    badgeText: '',
    coverImageUrl: '',
    imageAltText: '',
    sortOrder: '1',
    isActive: true,
  });

  // Featured Shop modal
  const [shopModal, setShopModal] = useState(false);
  const [editingFeatShop, setEditingFeatShop] = useState<CmsFeaturedShop | null>(null);
  const [shopForm, setShopForm] = useState({
    shopId: '',
    headline: '',
    badgeText: 'Featured',
    coverImageUrl: '',
    imageAltText: '',
    sortOrder: '1',
    isActive: true,
  });

  // Page modal
  const [pageModal, setPageModal] = useState(false);
  const [editingPage, setEditingPage] = useState<CmsPage | null>(null);
  const [pageRevisions, setPageRevisions] = useState<CmsPageRevision[]>([]);
  const [pageForm, setPageForm] = useState<{
    title: string;
    slug: string;
    pageType: CmsPageType;
    summary: string;
    content: string;
    heroImageUrl: string;
    heroAltText: string;
    metaTitle: string;
    metaDescription: string;
    isPublished: boolean;
    changeNote: string;
  }>({
    title: '',
    slug: '',
    pageType: 'static',
    summary: '',
    content: '',
    heroImageUrl: '',
    heroAltText: '',
    metaTitle: '',
    metaDescription: '',
    isPublished: true,
    changeNote: '',
  });

  // FAQ modal
  const [faqModal, setFaqModal] = useState(false);
  const [editingFaq, setEditingFaq] = useState<CmsFaq | null>(null);
  const [faqForm, setFaqForm] = useState<{
    category: CmsFaqCategory;
    question: string;
    answer: string;
    sortOrder: string;
    isFeatured: boolean;
    isPublished: boolean;
  }>({
    category: 'general',
    question: '',
    answer: '',
    sortOrder: '1',
    isFeatured: false,
    isPublished: true,
  });

  const [submitting, setSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [b, fc, fs, p, f, cats, shopsRes] = await Promise.all([
        cmsApi.listAdminBanners(),
        cmsApi.listAdminFeaturedCategories(),
        cmsApi.listAdminFeaturedShops(),
        cmsApi.listAdminPages(),
        cmsApi.listAdminFaqs(),
        adminMarketplaceApi.listAdminCategories().catch(() => [] as CategoryItem[]),
        api.get<{ shops: Array<{ id: string; name: string; verification_status?: string; is_active?: boolean }> }>('/api/shops/all-shops').catch(() => ({ data: { shops: [] } })),
      ]);
      setBanners(b);
      setFeaturedCategories(fc);
      setFeaturedShops(fs);
      setPages(p);
      setFaqs(f);
      setAllCategories(cats);
      setAllShops(shopsRes.data?.shops || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load CMS content.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const openBannerModal = (b?: CmsBanner) => {
    setEditingBanner(b || null);
    setBannerForm({
      title: b?.title || '',
      subtitle: b?.subtitle || '',
      badgeText: b?.badgeText || '',
      placement: b?.placement || 'homepage_hero',
      desktopImageUrl: b?.desktopImageUrl || '',
      mobileImageUrl: b?.mobileImageUrl || '',
      imageAltText: b?.imageAltText || '',
      ctaLabel: b?.ctaLabel || 'Explore Now',
      ctaUrl: b?.ctaUrl || '/deals',
      themeVariant: b?.themeVariant || 'indigo',
      sortOrder: String(b?.sortOrder ?? banners.length + 1),
      isActive: b ? b.isActive : true,
    });
    setBannerModal(true);
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        title: bannerForm.title,
        subtitle: bannerForm.subtitle || null,
        badgeText: bannerForm.badgeText || null,
        placement: bannerForm.placement,
        desktopImageUrl: bannerForm.desktopImageUrl || null,
        mobileImageUrl: bannerForm.mobileImageUrl || null,
        imageAltText: bannerForm.imageAltText || null,
        ctaLabel: bannerForm.ctaLabel || null,
        ctaUrl: bannerForm.ctaUrl || null,
        themeVariant: bannerForm.themeVariant,
        sortOrder: Number(bannerForm.sortOrder) || 0,
        isActive: bannerForm.isActive,
      };
      if (editingBanner) {
        await cmsApi.updateBanner(editingBanner.id, payload);
        toast.success('Banner updated.');
      } else {
        await cmsApi.createBanner(payload);
        toast.success('Banner created.');
      }
      setBannerModal(false);
      await loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save banner.'));
    } finally {
      setSubmitting(false);
    }
  };

  const openCatModal = (item?: CmsFeaturedCategory) => {
    setEditingFeatCat(item || null);
    setCatForm({
      categoryId: item?.categoryId || allCategories[0]?.id || '',
      customTitle: item?.customTitle || '',
      subtitle: item?.subtitle || '',
      badgeText: item?.badgeText || '',
      coverImageUrl: item?.coverImageUrl || '',
      imageAltText: item?.imageAltText || '',
      sortOrder: String(item?.sortOrder ?? featuredCategories.length + 1),
      isActive: item ? item.isActive : true,
    });
    setCatModal(true);
  };

  const handleSaveFeatCat = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        categoryId: catForm.categoryId,
        customTitle: catForm.customTitle || null,
        subtitle: catForm.subtitle || null,
        badgeText: catForm.badgeText || null,
        coverImageUrl: catForm.coverImageUrl || null,
        imageAltText: catForm.imageAltText || null,
        sortOrder: Number(catForm.sortOrder) || 0,
        isActive: catForm.isActive,
      };
      if (editingFeatCat) {
        await cmsApi.updateFeaturedCategory(editingFeatCat.id, payload);
        toast.success('Featured category updated.');
      } else {
        await cmsApi.createFeaturedCategory(payload);
        toast.success('Featured category added.');
      }
      setCatModal(false);
      await loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save featured category.'));
    } finally {
      setSubmitting(false);
    }
  };

  const openShopModal = (item?: CmsFeaturedShop) => {
    setEditingFeatShop(item || null);
    const firstVerified = allShops.find((s) => s.is_active !== false);
    setShopForm({
      shopId: item?.shopId || firstVerified?.id || '',
      headline: item?.headline || '',
      badgeText: item?.badgeText || 'Featured',
      coverImageUrl: item?.coverImageUrl || '',
      imageAltText: item?.imageAltText || '',
      sortOrder: String(item?.sortOrder ?? featuredShops.length + 1),
      isActive: item ? item.isActive : true,
    });
    setShopModal(true);
  };

  const handleSaveFeatShop = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        shopId: shopForm.shopId,
        headline: shopForm.headline || null,
        badgeText: shopForm.badgeText || null,
        coverImageUrl: shopForm.coverImageUrl || null,
        imageAltText: shopForm.imageAltText || null,
        sortOrder: Number(shopForm.sortOrder) || 0,
        isActive: shopForm.isActive,
      };
      if (editingFeatShop) {
        await cmsApi.updateFeaturedShop(editingFeatShop.id, payload);
        toast.success('Featured shop updated.');
      } else {
        await cmsApi.createFeaturedShop(payload);
        toast.success('Featured shop added.');
      }
      setShopModal(false);
      await loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save featured shop.'));
    } finally {
      setSubmitting(false);
    }
  };

  const openPageModal = async (p?: CmsPage) => {
    setEditingPage(p || null);
    setPageRevisions([]);
    setPageForm({
      title: p?.title || '',
      slug: p?.slug || '',
      pageType: p?.pageType || 'static',
      summary: p?.summary || '',
      content: p?.content || '# Page Heading\n\nWrite Markdown content here...',
      heroImageUrl: p?.heroImageUrl || '',
      heroAltText: p?.heroAltText || '',
      metaTitle: p?.metaTitle || '',
      metaDescription: p?.metaDescription || '',
      isPublished: p ? p.isPublished : true,
      changeNote: '',
    });
    setPageModal(true);
    if (p?.id) {
      cmsApi.getPageRevisions(p.id).then(setPageRevisions).catch(() => {});
    }
  };

  const handleSavePage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        title: pageForm.title,
        slug: pageForm.slug || undefined,
        pageType: pageForm.pageType,
        summary: pageForm.summary || null,
        content: pageForm.content,
        heroImageUrl: pageForm.heroImageUrl || null,
        heroAltText: pageForm.heroAltText || null,
        metaTitle: pageForm.metaTitle || null,
        metaDescription: pageForm.metaDescription || null,
        isPublished: pageForm.isPublished,
        changeNote: pageForm.changeNote || undefined,
      };
      if (editingPage) {
        await cmsApi.updatePage(editingPage.id, payload);
        toast.success(`Page "${pageForm.title}" updated.`);
      } else {
        await cmsApi.createPage(payload);
        toast.success(`Page "${pageForm.title}" created.`);
      }
      setPageModal(false);
      await loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save CMS page.'));
    } finally {
      setSubmitting(false);
    }
  };

  const openFaqModal = (f?: CmsFaq) => {
    setEditingFaq(f || null);
    setFaqForm({
      category: f?.category || 'general',
      question: f?.question || '',
      answer: f?.answer || '',
      sortOrder: String(f?.sortOrder ?? faqs.length + 1),
      isFeatured: Boolean(f?.isFeatured),
      isPublished: f ? f.isPublished : true,
    });
    setFaqModal(true);
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        category: faqForm.category,
        question: faqForm.question,
        answer: faqForm.answer,
        sortOrder: Number(faqForm.sortOrder) || 0,
        isFeatured: faqForm.isFeatured,
        isPublished: faqForm.isPublished,
      };
      if (editingFaq) {
        await cmsApi.updateFaq(editingFaq.id, payload);
        toast.success('FAQ updated.');
      } else {
        await cmsApi.createFaq(payload);
        toast.success('FAQ created.');
      }
      setFaqModal(false);
      await loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save FAQ.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Content Management System (CMS)"
        description="Manage homepage & promotional banners, featured categories & storefronts, legal policy pages, static pages, and FAQs."
        breadcrumbs={[{ label: 'Console', href: '/admin' }, { label: 'Content & CMS' }]}
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={() => void loadAll()}
            icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
          >
            Refresh
          </Button>
        }
      />

      <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200 w-fit">
        {[
          { id: 'banners', label: `Banners (${banners.length})`, icon: Layers },
          { id: 'categories', label: `Featured Categories (${featuredCategories.length})`, icon: Tags },
          { id: 'shops', label: `Featured Shops (${featuredShops.length})`, icon: Store },
          { id: 'pages', label: `Static & Policy Pages (${pages.length})`, icon: FileText },
          { id: 'faqs', label: `FAQs (${faqs.length})`, icon: HelpCircle },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as CmsTab)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === tab.id ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon size={13} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: BANNERS */}
      {activeTab === 'banners' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Homepage &amp; Promotional Banners</h2>
              <p className="text-xs text-slate-500">Banners automatically serve optimized Cloudinary desktop/mobile variants.</p>
            </div>
            <Button size="sm" variant="primary" icon={<Plus size={14} />} onClick={() => openBannerModal()}>
              Add Banner
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {banners.map((b) => (
              <div key={b.id} className="border border-slate-200 rounded-xl overflow-hidden flex flex-col bg-slate-50/40">
                <div className="h-32 bg-slate-900 relative overflow-hidden flex items-center justify-center">
                  {b.desktopImageUrl ? (
                    <OptimizedImage
                      src={b.desktopImageUrl}
                      alt={b.imageAltText || b.title}
                      preset="promo_banner"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-slate-400 flex flex-col items-center text-xs">
                      <ImageIcon size={22} />
                      <span className="mt-1">Theme gradient banner</span>
                    </div>
                  )}
                  <div className="absolute top-2 left-2 flex gap-1.5">
                    <Badge variant="primary" size="sm">{PLACEMENT_LABELS[b.placement]}</Badge>
                    <Badge variant={b.isActive ? 'success' : 'neutral'} size="sm">
                      {b.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{b.title}</h3>
                    {b.subtitle && <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{b.subtitle}</p>}
                    <p className="text-[11px] text-slate-400 mt-1.5">
                      Order #{b.sortOrder} · {b.clickCount} clicks · CTA: {b.ctaUrl || 'None'}
                    </p>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="outline" icon={<Pencil size={12} />} onClick={() => openBannerModal(b)}>
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<Trash2 size={12} />}
                      onClick={async () => {
                        await cmsApi.deleteBanner(b.id);
                        toast.success('Banner deleted.');
                        void loadAll();
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: FEATURED CATEGORIES */}
      {activeTab === 'categories' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Featured Categories Showcase</h2>
              <p className="text-xs text-slate-500">Curate the category tiles highlighted on the storefront homepage.</p>
            </div>
            <Button size="sm" variant="primary" icon={<Plus size={14} />} onClick={() => openCatModal()}>
              Feature Category
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredCategories.map((item) => (
              <div key={item.id} className="border border-slate-200 rounded-xl overflow-hidden bg-white flex flex-col">
                <div className="h-28 bg-slate-100 relative overflow-hidden flex items-center justify-center">
                  {item.coverImageUrl || item.categoryImageUrl ? (
                    <OptimizedImage
                      src={item.coverImageUrl || item.categoryImageUrl}
                      alt={item.imageAltText || item.categoryName}
                      preset="category_tile"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Tags size={24} className="text-slate-300" />
                  )}
                  <Badge variant={item.isActive ? 'success' : 'neutral'} size="sm" className="absolute top-2 right-2">
                    {item.isActive ? 'Active' : 'Hidden'}
                  </Badge>
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-900">{item.customTitle || item.categoryName}</p>
                    <p className="text-[11px] text-slate-500 line-clamp-2">{item.subtitle}</p>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="outline" onClick={() => openCatModal(item)}>Edit</Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await cmsApi.deleteFeaturedCategory(item.id);
                        toast.success('Removed from featured categories.');
                        void loadAll();
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: FEATURED SHOPS */}
      {activeTab === 'shops' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Featured Storefronts</h2>
              <p className="text-xs text-slate-500">Highlight verified, active shops on the marketplace homepage.</p>
            </div>
            <Button size="sm" variant="primary" icon={<Plus size={14} />} onClick={() => openShopModal()}>
              Feature Shop
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredShops.map((item) => (
              <div key={item.id} className="border border-slate-200 rounded-xl p-4 space-y-3 bg-white">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{item.shopName}</p>
                    <p className="text-[11px] text-slate-500">{item.headline || item.shopCategory}</p>
                  </div>
                  <Badge variant={item.isActive ? 'success' : 'neutral'} size="sm">
                    {item.isActive ? 'Active' : 'Hidden'}
                  </Badge>
                </div>
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="outline" onClick={() => openShopModal(item)}>Edit</Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await cmsApi.deleteFeaturedShop(item.id);
                      toast.success('Removed from featured shops.');
                      void loadAll();
                    }}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: STATIC & POLICY PAGES */}
      {activeTab === 'pages' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Static, Legal &amp; Policy Pages</h2>
              <p className="text-xs text-slate-500">Edit Terms &amp; Conditions, Privacy Policy, Return Policy, Shipping Policy, and custom pages.</p>
            </div>
            <Button size="sm" variant="primary" icon={<Plus size={14} />} onClick={() => openPageModal()}>
              New Static Page
            </Button>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
            {pages.map((p) => (
              <div key={p.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-slate-900">{p.title}</span>
                    <Badge variant={p.isSystemPage ? 'primary' : 'neutral'} size="sm">
                      {p.isSystemPage ? 'System Policy' : p.pageType}
                    </Badge>
                    <Badge variant={p.isPublished ? 'success' : 'warning'} size="sm">
                      {p.isPublished ? `Published v${p.version}` : 'Draft'}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500 font-mono">/pages/{p.slug}</p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`/pages/${p.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:text-indigo-600"
                  >
                    Preview
                  </a>
                  <Button size="sm" variant="outline" icon={<Pencil size={12} />} onClick={() => void openPageModal(p)}>
                    Edit
                  </Button>
                  {!p.isSystemPage && (
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<Trash2 size={12} />}
                      onClick={async () => {
                        await cmsApi.deletePage(p.id);
                        toast.success('Page deleted.');
                        void loadAll();
                      }}
                    >
                      Delete
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: FAQs */}
      {activeTab === 'faqs' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Frequently Asked Questions</h2>
              <p className="text-xs text-slate-500">Published on /faq with category filtering and search.</p>
            </div>
            <Button size="sm" variant="primary" icon={<Plus size={14} />} onClick={() => openFaqModal()}>
              Add FAQ
            </Button>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
            {faqs.map((f) => (
              <div key={f.id} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <Badge variant="primary" size="sm">{f.category}</Badge>
                    {f.isFeatured && <Badge variant="warning" size="sm">Featured</Badge>}
                    <Badge variant={f.isPublished ? 'success' : 'neutral'} size="sm">
                      {f.isPublished ? 'Published' : 'Draft'}
                    </Badge>
                  </div>
                  <p className="text-sm font-bold text-slate-900">{f.question}</p>
                  <p className="text-xs text-slate-600">{f.answer}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button size="sm" variant="outline" onClick={() => openFaqModal(f)}>Edit</Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await cmsApi.deleteFaq(f.id);
                      toast.success('FAQ deleted.');
                      void loadAll();
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BANNER MODAL */}
      {bannerModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveBanner} className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">{editingBanner ? 'Edit Banner' : 'Create Banner'}</h3>
              <button type="button" onClick={() => setBannerModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer"><X size={16} /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Title *</label>
                  <input type="text" required value={bannerForm.title} onChange={(e) => setBannerForm((p) => ({ ...p, title: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Placement</label>
                  <select value={bannerForm.placement} onChange={(e) => setBannerForm((p) => ({ ...p, placement: e.target.value as CmsBannerPlacement }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg bg-white">
                    {Object.entries(PLACEMENT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Subtitle</label>
                <textarea rows={2} value={bannerForm.subtitle} onChange={(e) => setBannerForm((p) => ({ ...p, subtitle: e.target.value }))} className="w-full p-2.5 border border-slate-300 rounded-lg" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Badge Text</label>
                  <input type="text" value={bannerForm.badgeText} onChange={(e) => setBannerForm((p) => ({ ...p, badgeText: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">CTA Label</label>
                  <input type="text" value={bannerForm.ctaLabel} onChange={(e) => setBannerForm((p) => ({ ...p, ctaLabel: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">CTA URL</label>
                  <input type="text" value={bannerForm.ctaUrl} onChange={(e) => setBannerForm((p) => ({ ...p, ctaUrl: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <ImageUploadField label="Desktop Banner Image" value={bannerForm.desktopImageUrl} onChange={(val) => setBannerForm((p) => ({ ...p, desktopImageUrl: val }))} aspect="banner" />
                <ImageUploadField label="Mobile Banner Image (Optional)" value={bannerForm.mobileImageUrl} onChange={(val) => setBannerForm((p) => ({ ...p, mobileImageUrl: val }))} aspect="banner" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Image Alt Text</label>
                  <input type="text" value={bannerForm.imageAltText} onChange={(e) => setBannerForm((p) => ({ ...p, imageAltText: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Theme Variant</label>
                  <select value={bannerForm.themeVariant} onChange={(e) => setBannerForm((p) => ({ ...p, themeVariant: e.target.value as CmsBannerTheme }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg bg-white">
                    {['indigo', 'dark', 'light', 'amber', 'emerald', 'rose'].map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Sort Order</label>
                  <input type="number" value={bannerForm.sortOrder} onChange={(e) => setBannerForm((p) => ({ ...p, sortOrder: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
                </div>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer pt-1">
                <input type="checkbox" checked={bannerForm.isActive} onChange={(e) => setBannerForm((p) => ({ ...p, isActive: e.target.checked }))} />
                <span className="font-semibold text-slate-700">Active on Storefront</span>
              </label>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <Button type="button" variant="outline" size="sm" onClick={() => setBannerModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm" loading={submitting}>Save Banner</Button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* FEATURED CATEGORY MODAL */}
      {catModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveFeatCat} className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">{editingFeatCat ? 'Edit Featured Category' : 'Add Featured Category'}</h3>
              <button type="button" onClick={() => setCatModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer"><X size={16} /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Category *</label>
                <select required value={catForm.categoryId} onChange={(e) => setCatForm((p) => ({ ...p, categoryId: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg bg-white">
                  {allCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Custom Title</label>
                  <input type="text" value={catForm.customTitle} onChange={(e) => setCatForm((p) => ({ ...p, customTitle: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Badge Text</label>
                  <input type="text" value={catForm.badgeText} onChange={(e) => setCatForm((p) => ({ ...p, badgeText: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
                </div>
              </div>
              <ImageUploadField label="Cover Image Override" value={catForm.coverImageUrl} onChange={(val) => setCatForm((p) => ({ ...p, coverImageUrl: val }))} aspect="banner" />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Image Alt Text</label>
                  <input type="text" value={catForm.imageAltText} onChange={(e) => setCatForm((p) => ({ ...p, imageAltText: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Sort Order</label>
                  <input type="number" value={catForm.sortOrder} onChange={(e) => setCatForm((p) => ({ ...p, sortOrder: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
                </div>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={catForm.isActive} onChange={(e) => setCatForm((p) => ({ ...p, isActive: e.target.checked }))} />
                <span className="font-semibold text-slate-700">Active</span>
              </label>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <Button type="button" variant="outline" size="sm" onClick={() => setCatModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm" loading={submitting}>Save</Button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* FEATURED SHOP MODAL */}
      {shopModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveFeatShop} className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">{editingFeatShop ? 'Edit Featured Shop' : 'Feature a Shop'}</h3>
              <button type="button" onClick={() => setShopModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer"><X size={16} /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Storefront *</label>
                <select required value={shopForm.shopId} onChange={(e) => setShopForm((p) => ({ ...p, shopId: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg bg-white">
                  {allShops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Headline</label>
                  <input type="text" value={shopForm.headline} onChange={(e) => setShopForm((p) => ({ ...p, headline: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Badge Text</label>
                  <input type="text" value={shopForm.badgeText} onChange={(e) => setShopForm((p) => ({ ...p, badgeText: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
                </div>
              </div>
              <ImageUploadField label="Spotlight Cover Override" value={shopForm.coverImageUrl} onChange={(val) => setShopForm((p) => ({ ...p, coverImageUrl: val }))} aspect="banner" />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Sort Order</label>
                  <input type="number" value={shopForm.sortOrder} onChange={(e) => setShopForm((p) => ({ ...p, sortOrder: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer pt-5">
                  <input type="checkbox" checked={shopForm.isActive} onChange={(e) => setShopForm((p) => ({ ...p, isActive: e.target.checked }))} />
                  <span className="font-semibold text-slate-700">Active</span>
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <Button type="button" variant="outline" size="sm" onClick={() => setShopModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm" loading={submitting}>Save</Button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* PAGE EDITOR MODAL */}
      {pageModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form onSubmit={handleSavePage} className="bg-white rounded-2xl border border-slate-200 max-w-5xl w-full max-h-[92vh] overflow-y-auto shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">{editingPage ? `Edit Page: ${editingPage.title}` : 'Create Static Page'}</h3>
              <button type="button" onClick={() => setPageModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer"><X size={16} /></button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Title *</label>
                  <input type="text" required value={pageForm.title} onChange={(e) => setPageForm((p) => ({ ...p, title: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Slug *</label>
                  <input type="text" required disabled={Boolean(editingPage?.isSystemPage)} value={pageForm.slug} onChange={(e) => setPageForm((p) => ({ ...p, slug: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono disabled:bg-slate-100" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Type</label>
                  <select value={pageForm.pageType} onChange={(e) => setPageForm((p) => ({ ...p, pageType: e.target.value as CmsPageType }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg bg-white">
                    <option value="static">Static Page</option>
                    <option value="policy">Policy</option>
                    <option value="legal">Legal</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Summary</label>
                <input type="text" value={pageForm.summary} onChange={(e) => setPageForm((p) => ({ ...p, summary: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Markdown Content *</label>
                  <textarea rows={12} required value={pageForm.content} onChange={(e) => setPageForm((p) => ({ ...p, content: e.target.value }))} className="w-full p-3 border border-slate-300 rounded-lg font-mono text-xs" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Live Safe Preview</label>
                  <div className="h-[268px] overflow-y-auto p-3.5 border border-slate-200 rounded-lg bg-slate-50">
                    <SafeMarkdownRenderer content={pageForm.content} />
                  </div>
                </div>
              </div>

              <ImageUploadField label="Hero Image (Optional)" value={pageForm.heroImageUrl} onChange={(val) => setPageForm((p) => ({ ...p, heroImageUrl: val }))} aspect="banner" />

              {editingPage && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Revision Change Note</label>
                    <input type="text" value={pageForm.changeNote} onChange={(e) => setPageForm((p) => ({ ...p, changeNote: e.target.value }))} placeholder="e.g. Updated GST refund wording" className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={pageForm.isPublished} onChange={(e) => setPageForm((p) => ({ ...p, isPublished: e.target.checked }))} />
                      <span className="font-semibold text-slate-700">Published</span>
                    </label>
                  </div>
                </div>
              )}

              {pageRevisions.length > 0 && (
                <div className="border-t border-slate-200 pt-3">
                  <p className="font-semibold text-slate-700 mb-1.5">Recent Revisions ({pageRevisions.length})</p>
                  <div className="flex flex-wrap gap-2">
                    {pageRevisions.slice(0, 5).map((r) => (
                      <span key={r.id} className="px-2 py-1 rounded bg-slate-100 text-[11px] text-slate-600">
                        v{r.version} · {r.changeNote || 'Updated'}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <Button type="button" variant="outline" size="sm" onClick={() => setPageModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm" loading={submitting}>Save Page</Button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* FAQ MODAL */}
      {faqModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveFaq} className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">{editingFaq ? 'Edit FAQ' : 'Add FAQ'}</h3>
              <button type="button" onClick={() => setFaqModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer"><X size={16} /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select value={faqForm.category} onChange={(e) => setFaqForm((p) => ({ ...p, category: e.target.value as CmsFaqCategory }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg bg-white">
                    {['general', 'orders', 'shipping', 'returns', 'payments', 'sellers', 'account'].map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Sort Order</label>
                  <input type="number" value={faqForm.sortOrder} onChange={(e) => setFaqForm((p) => ({ ...p, sortOrder: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Question *</label>
                <input type="text" required value={faqForm.question} onChange={(e) => setFaqForm((p) => ({ ...p, question: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Answer *</label>
                <textarea rows={4} required value={faqForm.answer} onChange={(e) => setFaqForm((p) => ({ ...p, answer: e.target.value }))} className="w-full p-2.5 border border-slate-300 rounded-lg" />
              </div>
              <div className="flex items-center gap-4">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={faqForm.isFeatured} onChange={(e) => setFaqForm((p) => ({ ...p, isFeatured: e.target.checked }))} />
                  <span className="font-semibold text-slate-700">Featured</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={faqForm.isPublished} onChange={(e) => setFaqForm((p) => ({ ...p, isPublished: e.target.checked }))} />
                  <span className="font-semibold text-slate-700">Published</span>
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <Button type="button" variant="outline" size="sm" onClick={() => setFaqModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm" loading={submitting}>Save FAQ</Button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

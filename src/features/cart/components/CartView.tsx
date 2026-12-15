
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight, RefreshCw, ShoppingCart, Lock, User, Trash2, ArrowLeft } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import { useCartStore } from '../store/useCartStore';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useAddressStore } from '@/features/addresses/store/useAddressStore';
import { useCheckoutStore } from '@/features/checkout/store/useCheckoutStore';
import AuthModal from '@/components/AuthModal';
import AddressModal from '@/features/addresses/components/AddressModal';
import AddressRequiredModal from '@/features/checkout/components/AddressRequiredModal';
import CartItemRow from './CartItem';
import CartEmpty from './CartEmpty';
import CartSummary from './CartSummary';
import { RecommendedProductsSection } from '@/features/engagement';

export default function CartView() {
  const router = useRouter();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAddressRequiredModalOpen, setIsAddressRequiredModalOpen] = useState(false);
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);

  const cart = useCartStore((state) => state.cart);
  const loading = useCartStore((state) => state.loading);
  const error = useCartStore((state) => state.error);
  const requiresAuth = useCartStore((state) => state.requiresAuth);
  const fetchCart = useCartStore((state) => state.fetchCart);

  const user = useAuthStore((state) => state.user);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const { addresses, fetchAddresses } = useAddressStore();

  const handleProceedToCheckout = async () => {
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }

    let userAddresses = useAddressStore.getState().addresses;
    if (!useAddressStore.getState().hasFetched) {
      await useAddressStore.getState().fetchAddresses();
      userAddresses = useAddressStore.getState().addresses;
    }

    if (userAddresses.length === 0) {
      setIsAddressRequiredModalOpen(true);
      return;
    }

    router.push('/checkout');
  };

  useEffect(() => {
    // Only attempt to fetch when user is signed in or session is not yet initialized
    if (!isInitialized || user) {
      void fetchCart();
    }
  }, [fetchCart, user, isInitialized]);

  const items = cart?.items ?? [];
  const itemCount = items.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );

  const isGuest = (!user && isInitialized) || requiresAuth;

  return (
    <>
      <main className="max-w-[1700px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-20 sm:pb-28">
        {/* Page Header with Breadcrumbs & Clear Action */}
        <div className="mb-8">
          <PageHeader
            title="Shopping Cart"
            description={
              !loading && !isGuest
                ? `${itemCount} ${itemCount === 1 ? 'item' : 'items'} in your shopping cart`
                : undefined
            }
            breadcrumbs={[
              { label: "Home", href: "/" },
              { label: "Your Cart" },
            ]}
            actions={
              !loading && !isGuest && items.length > 0 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 size={14} />}
                  onClick={() => {
                    if (window.confirm('Are you sure you want to remove all items from your cart?')) {
                      void useCartStore.getState().clearCart();
                    }
                  }}
                >
                  Clear cart
                </Button>
              ) : undefined
            }
          />
        </div>

        {/* Real Server Error Alert (not shown for guest state) */}
        {error && !isGuest && (
          <div
            role="alert"
            className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 p-4 sm:p-5 text-xs sm:text-sm text-rose-700"
          >
            <p className="font-medium">{error}</p>
            <Button
              variant="ghost"
              size="sm"
              icon={<RefreshCw size={13} />}
              onClick={() => void fetchCart()}
            >
              Try again
            </Button>
          </div>
        )}

        {/* Unauthenticated / Guest View */}
        {isGuest ? (
          <div className="max-w-2xl mx-auto my-8 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-12 text-center shadow-xs">
              <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 mx-auto mb-5 border border-slate-200/60">
                <Lock size={26} strokeWidth={1.75} />
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
                Sign in to view your cart
              </h2>

              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mb-6 leading-relaxed">
                Your shopping bag is safely stored in your account. Sign in to view items, access wholesale pricing, and proceed to checkout.
              </p>

              <div className="mt-8 mb-10 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-5">
                <Button
                  variant="primary"
                  size="lg"
                  icon={<User size={18} />}
                  onClick={() => setIsAuthModalOpen(true)}
                  className="w-full sm:w-auto min-h-[48px] sm:min-h-[52px] px-8"
                >
                  Sign In to Account
                </Button>
                <Link href="/" className="w-full sm:w-auto">
                  <Button
                    variant="outline"
                    size="lg"
                    icon={<ArrowLeft size={18} />}
                    className="w-full min-h-[48px] sm:min-h-[52px] px-8"
                  >
                    Explore Marketplace
                  </Button>
                </Link>
              </div>

              {/* Account Benefits Strip */}
              <div className="mt-8 pt-6 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <p className="text-xs font-semibold text-slate-900">Device Sync</p>
                  <p className="text-[11px] text-slate-500 mt-1">Seamless cart access on desktop and mobile.</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <p className="text-xs font-semibold text-slate-900">Buyer Protection</p>
                  <p className="text-[11px] text-slate-500 mt-1">100% verified merchant guarantee.</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <p className="text-xs font-semibold text-slate-900">Tier Discounts</p>
                  <p className="text-[11px] text-slate-500 mt-1">Member-exclusive retail and bulk rates.</p>
                </div>
              </div>
            </div>

            {/* Quick Explore Categories */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              <p className="text-xs sm:text-sm font-semibold text-slate-700 mb-3.5">Popular Marketplace Categories</p>
              <div className="flex flex-wrap gap-2.5">
                {['All Products', 'Electronics', 'Fashion', 'Home & Living', 'Grocery', 'Automotive'].map((cat) => (
                  <Link
                    key={cat}
                    href={cat === 'All Products' ? '/' : `/?category=${encodeURIComponent(cat)}`}
                    className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-medium transition-colors"
                  >
                    {cat}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        ) : loading && !cart ? (
          /* Loading Skeleton State */
          <div className="flex flex-col lg:flex-row items-start gap-8">
            <div className="w-full flex-1 min-w-0 bg-white border border-slate-200 rounded-xl p-6 shadow-xs divide-y divide-slate-100">
              {[1, 2, 3].map((n) => (
                <div key={n} className="flex gap-4 py-4 first:pt-0 last:pb-0 animate-pulse">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg bg-slate-100 shrink-0" />
                  <div className="flex-1 space-y-2.5 py-1">
                    <div className="h-4 bg-slate-100 rounded w-2/3" />
                    <div className="h-3 bg-slate-100 rounded w-1/4" />
                    <div className="h-6 bg-slate-100 rounded w-24 mt-2" />
                  </div>
                </div>
              ))}
            </div>
            <div className="w-full lg:w-[380px] xl:w-[420px] shrink-0 bg-white border border-slate-200 rounded-xl p-6 shadow-xs animate-pulse space-y-4">
              <div className="h-4 bg-slate-100 rounded w-1/3" />
              <div className="h-3 bg-slate-100 rounded w-full" />
              <div className="h-3 bg-slate-100 rounded w-full" />
              <div className="h-11 bg-slate-100 rounded w-full mt-4" />
            </div>
          </div>
        ) : error && !cart ? (
          /* Loading Failure Card */
          <div className="max-w-lg mx-auto my-8">
            <EmptyState
              icon={ShoppingCart}
              title="We couldn't load your cart"
              description="An error occurred while fetching your shopping cart. Please check your internet connection and try again."
              actionLabel="Retry"
              onAction={() => void fetchCart()}
              actionIcon={<RefreshCw size={15} />}
            />
          </div>
        ) : items.length === 0 ? (
          /* Empty Cart State */
          <div className="max-w-2xl mx-auto my-6">
            <CartEmpty />
          </div>
        ) : (
          /* Populated Cart Layout (Robust Flex Layout with Dedicated Summary Column) */
          <div className="flex flex-col lg:flex-row items-start gap-8">
            {/* Left: Cart Items List */}
            <div className="w-full flex-1 min-w-0 space-y-4">
              <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-slate-900">Cart Items</h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">Review and manage your selected items</p>
                  </div>
                  <Badge variant="neutral" size="sm">
                    {itemCount} {itemCount === 1 ? 'item' : 'items'}
                  </Badge>
                </div>

                <div className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <CartItemRow key={item.id} item={item} />
                  ))}
                </div>
              </section>

              {/* Delivery info banner */}
              <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm">
                <div className="flex items-center gap-2.5 text-indigo-900">
                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                    ✓
                  </span>
                  <span className="font-medium">All items in your cart qualify for free nationwide dispatch.</span>
                </div>
                <Link href="/" className="font-semibold text-indigo-600 hover:text-indigo-700 whitespace-nowrap shrink-0">
                  Add more items →
                </Link>
              </div>
            </div>

            {/* Right: Sticky Order Summary (Controlled width, clearly below header) */}
            <div className="w-full lg:w-[380px] xl:w-[420px] shrink-0 lg:sticky lg:top-36">
              <CartSummary
                items={items}
                onProceedToCheckout={handleProceedToCheckout}
              />
            </div>
          </div>
        )}

        <RecommendedProductsSection
          limit={4}
          excludeIds={items.map((it) => it.product_id)}
          title="You Might Also Like"
          subtitle="Popular picks and personalized suggestions to complete your order"
        />
      </main>

      {/* Auth Modal for inline login without navigation */}
      {isAuthModalOpen && (
        <AuthModal onClose={() => setIsAuthModalOpen(false)} />
      )}

      {/* Address Selection / Warning Modal */}
      <AddressRequiredModal
        isOpen={isAddressRequiredModalOpen}
        onClose={() => setIsAddressRequiredModalOpen(false)}
        addresses={addresses}
        selectedAddressId={useCheckoutStore.getState().selectedAddressId}
        onAddNewAddress={() => {
          setIsAddressRequiredModalOpen(false);
          setIsAddressModalOpen(true);
        }}
        onSelectAddressAndProceed={(address) => {
          useCheckoutStore.getState().setSelectedAddressId(address.id);
          setIsAddressRequiredModalOpen(false);
          router.push('/checkout');
        }}
      />

      {/* Add Address Form Modal */}
      <AddressModal
        isOpen={isAddressModalOpen}
        onClose={() => {
          setIsAddressModalOpen(false);
          setIsAddressRequiredModalOpen(true);
        }}
        onSuccess={() => {
          setIsAddressModalOpen(false);
          void fetchAddresses().then(() => {
            setIsAddressRequiredModalOpen(true);
          });
        }}
        title="Add Delivery Address"
      />
    </>
  );
}

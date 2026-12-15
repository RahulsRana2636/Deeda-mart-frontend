"use client";

import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, ShoppingBag } from "lucide-react";
import { toast } from "react-toastify";

import PageHeader from "@/components/ui/PageHeader";
import EmptyState from "@/components/ui/EmptyState";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { useAddressStore } from "@/features/addresses/store/useAddressStore";
import { useCartStore } from "@/features/cart/store/useCartStore";
import { useOrderStore } from "@/features/orders/store/useOrderStore";
import { generateIdempotencyKey } from "@/features/orders/utils/order.utils";
import { useRazorpayCheckout } from "@/features/payments";
import AddressModal from "@/features/addresses/components/AddressModal";
import AddressRequiredModal from "./AddressRequiredModal";

import { useCheckoutStore } from "../store/useCheckoutStore";
import { CouponPickerBox, useCouponStore } from "@/features/coupons";
import { CheckoutLoyaltyBox, useLoyaltyStore } from "@/features/loyalty";
import CheckoutAddressCard from "./CheckoutAddressCard";
import CheckoutItemsReview from "./CheckoutItemsReview";
import CheckoutPaymentMethod from "./CheckoutPaymentMethod";
import CheckoutOrderSummary from "./CheckoutOrderSummary";
import CheckoutSkeleton from "./CheckoutSkeleton";

export const CheckoutView: React.FC = () => {
  const router = useRouter();
  const { user, isInitialized } = useAuthStore();
  const { addresses, fetchAddresses } = useAddressStore();

  const {
    preview,
    loading,
    error,
    selectedPaymentMethod,
    selectedAddressId,
    fetchPreview,
    setSelectedAddressId,
    setSelectedPaymentMethod,
  } = useCheckoutStore();
  const { appliedCouponCode, removeCoupon, revalidateAppliedCoupon } = useCouponStore();
  const { redeemAtCheckout, setRedeemAtCheckout, resetCheckoutRedemption } = useLoyaltyStore();

  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [isSelectAddressOpen, setIsSelectAddressOpen] = useState(false);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [showGstFields, setShowGstFields] = useState(false);
  const [buyerGstin, setBuyerGstin] = useState("");
  const [buyerBusinessName, setBuyerBusinessName] = useState("");
  const idempotencyKeyRef = useRef<string | null>(null);

  const { openCheckout, isInitiating, isCheckoutOpen, isVerifying } = useRazorpayCheckout();

  // Initialize or maintain a stable idempotency key for this checkout session
  useEffect(() => {
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = generateIdempotencyKey();
    }
  }, []);

  // Fetch addresses and checkout preview on mount
  useEffect(() => {
    if (isInitialized && !user) {
      router.push("/cart");
      return;
    }

    if (user) {
      void fetchAddresses();
      void fetchPreview(undefined, appliedCouponCode || undefined, redeemAtCheckout);
      if (appliedCouponCode) {
        void revalidateAppliedCoupon();
      }
    }
  }, [user, isInitialized, fetchAddresses, fetchPreview, appliedCouponCode, redeemAtCheckout, revalidateAppliedCoupon, router]);

  const handlePlaceOrder = async () => {
    if (isSubmittingOrder) return;

    const shippingAddressId = selectedAddressId || preview?.address?.id;
    if (!shippingAddressId) {
      toast.warning("Please select or add a delivery address to proceed.");
      setIsSelectAddressOpen(true);
      return;
    }

    if (!preview?.items || preview.items.length === 0) {
      toast.error("Your cart is empty. Please add items before placing an order.");
      router.push("/cart");
      return;
    }

    setIsSubmittingOrder(true);

    try {
      const key = idempotencyKeyRef.current || generateIdempotencyKey();
      idempotencyKeyRef.current = key;

      const cleanedGstin = showGstFields ? buyerGstin.trim().toUpperCase() : "";
      const cleanedBiz = showGstFields ? buyerBusinessName.trim() : "";

      const activeCouponCode = preview?.summary?.appliedCoupon?.code || appliedCouponCode || undefined;

      const order = await useOrderStore.getState().createOrder(
        {
          shippingAddressId,
          paymentMethod: selectedPaymentMethod,
          ...(cleanedGstin ? { buyerGstin: cleanedGstin } : {}),
          ...(cleanedBiz ? { buyerBusinessName: cleanedBiz } : {}),
          ...(activeCouponCode ? { couponCode: activeCouponCode } : {}),
          ...(redeemAtCheckout ? { redeemLoyaltyPoints: true } : {}),
        },
        key,
      );

      // Reset idempotency key, coupon, and loyalty toggle for future checkouts
      idempotencyKeyRef.current = null;
      removeCoupon();
      resetCheckoutRedemption();

      // 1. Cash on Delivery Flow
      if (selectedPaymentMethod === "cod") {
        await useCartStore.getState().fetchCart();
        toast.success(`Order placed successfully! Order #${order.orderNumber}`);
        router.push(`/order-confirmation/${order.orderId}`);
        return;
      }

      // 2. Online Payment Flow (Razorpay Standard Checkout, Webhook-Only Settlement)
      await openCheckout({
        orderId: order.orderId,
        orderNumber: order.orderNumber,
        amount: order.grandTotal,
        customerName: order.customerName || user?.name,
        customerEmail: user?.email,
        customerPhone: order.customerPhone || preview?.address?.phone,
        paymentMethod: selectedPaymentMethod,
        onSubmitted: () => {
          router.push(`/payment/pending?orderId=${order.orderId}&awaitingWebhook=true`);
        },
        onDismiss: () => {
          router.push(`/payment/failure?orderId=${order.orderId}&reason=dismissed`);
        },
        onFailure: (failReason) => {
          router.push(
            `/payment/pending?orderId=${order.orderId}&awaitingFailureWebhook=true&reason=${encodeURIComponent(failReason)}`
          );
        },
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Failed to place order. Please try again.";
      toast.error(msg);
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  const itemCount = preview?.items.reduce((sum, it) => sum + it.quantity, 0) ?? 0;

  return (
    <>
      <main className="max-w-[1700px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-20 sm:pb-28">
        {/* Page Header with Breadcrumbs */}
        <div className="mb-8">
          <PageHeader
            title="Review & Place Order"
            description="Confirm your delivery address, order items, and payment method"
            breadcrumbs={[
              { label: "Home", href: "/" },
              { label: "Cart", href: "/cart" },
              { label: "Checkout" },
            ]}
          />
        </div>

        {/* Main Content Area */}
        {loading && !preview ? (
          <CheckoutSkeleton />
        ) : error ? (
          <div className="max-w-md mx-auto my-10">
            <EmptyState
              icon={ShieldAlert}
              title="Unable to proceed with checkout"
              description={error}
              actionLabel="Try Again"
              onAction={() => fetchPreview()}
            />
          </div>
        ) : preview ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column (8 cols): Delivery Address, Order Items, Payment Method */}
            <div className="lg:col-span-8 space-y-6">
              {/* 1. Delivery Address Card */}
              <CheckoutAddressCard
                address={preview.address}
                onChangeAddress={() => setIsSelectAddressOpen(true)}
              />

              {/* 2. Order Items Review */}
              <CheckoutItemsReview items={preview.items} />

              {/* 3. Payment Method Selection */}
              <CheckoutPaymentMethod
                selectedMethod={selectedPaymentMethod}
                onSelectMethod={setSelectedPaymentMethod}
              />

              {/* 4. Optional B2B GST Billing Details */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showGstFields}
                    onChange={(e) => setShowGstFields(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-xs font-bold text-slate-900">
                    Add GSTIN for Business Tax Invoice (Optional B2B Input Tax Credit)
                  </span>
                </label>

                {showGstFields && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-slate-700">
                        Buyer GSTIN (15 characters)
                      </label>
                      <input
                        type="text"
                        maxLength={15}
                        value={buyerGstin}
                        onChange={(e) => setBuyerGstin(e.target.value.toUpperCase())}
                        placeholder="e.g. 03ABCDE1234F1Z5"
                        className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg font-mono uppercase focus:border-indigo-600 outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-slate-700">
                        Registered Business / Legal Name
                      </label>
                      <input
                        type="text"
                        value={buyerBusinessName}
                        onChange={(e) => setBuyerBusinessName(e.target.value)}
                        placeholder="e.g. Acme Retail Pvt. Ltd."
                        className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg focus:border-indigo-600 outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column (4 cols): Coupons + Loyalty + Sticky Order Summary */}
            <div className="lg:col-span-4 space-y-5">
              <CouponPickerBox
                disabled={isSubmittingOrder || isInitiating || isCheckoutOpen || isVerifying}
                onCouponChanged={(applied) => {
                  idempotencyKeyRef.current = generateIdempotencyKey();
                  void fetchPreview(
                    selectedAddressId || preview?.address?.id || undefined,
                    applied?.code,
                    redeemAtCheckout,
                  );
                }}
              />

              <CheckoutLoyaltyBox
                loyalty={preview.summary.loyalty}
                redeemEnabled={redeemAtCheckout}
                onToggleRedeem={(enabled) => {
                  idempotencyKeyRef.current = generateIdempotencyKey();
                  setRedeemAtCheckout(enabled);
                  void fetchPreview(
                    selectedAddressId || preview?.address?.id || undefined,
                    appliedCouponCode || undefined,
                    enabled,
                  );
                }}
              />

              <CheckoutOrderSummary
                summary={preview.summary}
                itemCount={itemCount}
                onPlaceOrder={handlePlaceOrder}
                isSubmitting={isSubmittingOrder || isInitiating || isCheckoutOpen || isVerifying}
                paymentMethod={selectedPaymentMethod}
              />
            </div>
          </div>
        ) : (
          <div className="max-w-md mx-auto my-12">
            <EmptyState
              icon={ShoppingBag}
              title="No checkout session found"
              description="Add items to your cart to begin checkout."
              actionLabel="Go to Cart"
              actionHref="/cart"
            />
          </div>
        )}
      </main>

      {/* Address Selection Modal */}
      <AddressRequiredModal
        isOpen={isSelectAddressOpen}
        onClose={() => setIsSelectAddressOpen(false)}
        addresses={addresses}
        selectedAddressId={selectedAddressId || preview?.address?.id}
        onAddNewAddress={() => {
          setIsSelectAddressOpen(false);
          setIsAddressModalOpen(true);
        }}
        onSelectAddressAndProceed={(address) => {
          setSelectedAddressId(address.id, appliedCouponCode || undefined, redeemAtCheckout);
          setIsSelectAddressOpen(false);
        }}
      />

      {/* Add New Address Modal */}
      <AddressModal
        isOpen={isAddressModalOpen}
        onClose={() => setIsAddressModalOpen(false)}
        onSuccess={() => {
          setIsAddressModalOpen(false);
          void fetchAddresses().then(() => {
            void fetchPreview(undefined, appliedCouponCode || undefined, redeemAtCheckout);
          });
        }}
        title="Add Delivery Address"
      />
    </>
  );
};

export default CheckoutView;

"use client";

import { useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { useOrderStore } from "@/features/orders/store/useOrderStore";
import { orderApi } from "@/features/orders/services/orderApi";
import { useCartStore } from "@/features/cart/store/useCartStore";
import { paymentApi } from "../services/paymentApi";
import { loadRazorpayScript } from "../utils/razorpayLoader";
import type {
  PaymentMethod,
  VerifyPaymentData,
  RazorpayCheckoutOptions,
  RazorpaySuccessResponse,
} from "../types/payment.types";

export interface OpenRazorpayCheckoutParams {
  orderId: string;
  orderNumber: string;
  amount: number; // In standard INR (e.g. 2849)
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  paymentMethod?: PaymentMethod | null;
  notes?: Record<string, string>;
  onSuccess?: (verifyData: VerifyPaymentData) => void;
  onSubmitted?: () => void;
  onDismiss?: () => void;
  onFailure?: (errorMessage: string) => void;
}

export interface UseRazorpayCheckoutReturn {
  isInitiating: boolean;
  isCheckoutOpen: boolean;
  isVerifying: boolean;
  error: string | null;
  openCheckout: (params: OpenRazorpayCheckoutParams) => Promise<void>;
  resetPaymentState: () => void;
}

export const useRazorpayCheckout = (): UseRazorpayCheckoutReturn => {
  const router = useRouter();
  const [isInitiating, setIsInitiating] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Prevent multiple concurrent triggers
  const inProgressRef = useRef(false);

  const resetPaymentState = useCallback(() => {
    setIsInitiating(false);
    setIsCheckoutOpen(false);
    setIsVerifying(false);
    setError(null);
    inProgressRef.current = false;
  }, []);

  const openCheckout = useCallback(
    async ({
      orderId,
      orderNumber,
      amount,
      customerName,
      customerEmail,
      customerPhone,
      paymentMethod,
      notes,
      onSubmitted,
      onDismiss,
      onFailure,
    }: OpenRazorpayCheckoutParams): Promise<void> => {
      if (inProgressRef.current) {
        return;
      }

      inProgressRef.current = true;
      setIsInitiating(true);
      setError(null);

      try {
        // 1. Ensure Razorpay SDK script is loaded
        const isLoaded = await loadRazorpayScript();
        if (!isLoaded || !window.Razorpay) {
          throw new Error(
            "Failed to load Razorpay payment SDK. Please check your network or ad-blocker."
          );
        }

        // 2. Call backend to initiate payment session
        const initiateData = await paymentApi.initiatePayment({
          orderId,
          paymentMethod: paymentMethod ?? null,
        });

        // Warm up Next.js routes so transition after payment is instant
        router.prefetch(`/payment/success?orderId=${orderId}`);
        router.prefetch(`/payment/pending?orderId=${orderId}&awaitingWebhook=true`);

        // 3. Resolve Public Key (prefer backend response, fallback to env)
        const keyId =
          initiateData.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
        if (!keyId) {
          throw new Error("Razorpay configuration error: Key ID not available.");
        }

        // 4. Construct Razorpay Checkout options
        // Razorpay SDK requires minor units (paise) on the wire
        const options: RazorpayCheckoutOptions = {
          key: keyId,
          amount: Math.round(initiateData.amount * 100),
          currency: initiateData.currency || "INR",
          name: "Deeda-Mart",
          description: `Order #${initiateData.orderNumber || orderNumber}`,
          order_id: initiateData.gatewayOrderId,
          prefill: {
            name: customerName || undefined,
            email: customerEmail || undefined,
            contact: customerPhone || undefined,
          },
          notes: {
            orderId,
            orderNumber: initiateData.orderNumber || orderNumber,
            ...notes,
          },
          theme: {
            color: "#4f46e5", // Indigo-600
          },
          handler: async (_response: RazorpaySuccessResponse) => {
            // Webhook-only settlement: Do NOT settle via client /verify endpoint.
            // Quickly check whether the webhook already settled the order before flashing /payment/pending.
            setIsCheckoutOpen(false);
            setIsVerifying(true);

            try {
              const quickDelaysMs = [0, 300, 300, 350];
              for (const delayMs of quickDelaysMs) {
                if (delayMs > 0) {
                  await new Promise((resolve) => setTimeout(resolve, delayMs));
                }

                try {
                  const statusSummary = await orderApi.getOrderStatus(orderId);
                  if (
                    statusSummary.paymentStatus === "paid" &&
                    statusSummary.status !== "payment_failed"
                  ) {
                    setIsVerifying(false);
                    inProgressRef.current = false;
                    void useCartStore.getState().fetchCart();
                    void useOrderStore.getState().fetchOrderById(orderId);
                    toast.success("Payment confirmed! Order placed.");
                    router.replace(`/payment/success?orderId=${orderId}`);
                    return;
                  }

                  if (statusSummary.paymentStatus === "refunded") {
                    setIsVerifying(false);
                    inProgressRef.current = false;
                    router.replace(`/payment/failure?orderId=${orderId}&reason=refunded`);
                    return;
                  }

                  if (
                    statusSummary.paymentStatus === "failed" ||
                    statusSummary.status === "payment_failed"
                  ) {
                    setIsVerifying(false);
                    inProgressRef.current = false;
                    router.replace(`/payment/failure?orderId=${orderId}`);
                    return;
                  }
                } catch {
                  // Ignore transient polling error during burst check
                }
              }
            } finally {
              setIsVerifying(false);
              inProgressRef.current = false;
            }

            toast.info("Payment submitted! Confirming your payment with your bank...");

            if (onSubmitted) {
              onSubmitted();
            } else {
              router.push(`/payment/pending?orderId=${orderId}&awaitingWebhook=true`);
            }
          },
          modal: {
            ondismiss: async () => {
              setIsCheckoutOpen(false);
              inProgressRef.current = false;

              try {
                const abortRes = await paymentApi.abortPayment({
                  orderId,
                  gatewayOrderId: initiateData.gatewayOrderId,
                });

                try {
                  await useOrderStore.getState().fetchOrderById(orderId);
                } catch {
                  // Non-fatal
                }

                if (abortRes.paymentStatus === "paid") {
                  router.push(`/payment/success?orderId=${orderId}`);
                  return;
                }
              } catch {
                // Non-fatal fallback; redirect to failure view
              }

              toast.error("Payment was not completed. Order marked as failed.");

              if (onDismiss) {
                onDismiss();
              } else {
                router.push(`/payment/failure?orderId=${orderId}&reason=dismissed`);
              }
            },
            confirm_close: true,
          },
        };

        // 6. Launch Razorpay Checkout Modal
        const rzp = new window.Razorpay(options);

        // Gateway failure event listener (webhook handles authoritative DB update)
        rzp.on("payment.failed", (failResponse: any) => {
          setIsCheckoutOpen(false);
          inProgressRef.current = false;
          const failMsg =
            failResponse.error?.description ||
            "Payment was declined by bank or gateway.";
          setError(failMsg);
          toast.error(`Payment failed: ${failMsg}`);

          if (onFailure) {
            onFailure(failMsg);
          } else {
            router.push(
              `/payment/pending?orderId=${orderId}&awaitingFailureWebhook=true&reason=${encodeURIComponent(failMsg)}`
            );
          }
        });

        setIsInitiating(false);
        setIsCheckoutOpen(true);
        rzp.open();
      } catch (err) {
        setIsInitiating(false);
        setIsCheckoutOpen(false);
        inProgressRef.current = false;
        const msg =
          err instanceof Error
            ? err.message
            : "An unexpected error occurred while launching payment.";
        setError(msg);
        toast.error(msg);

        if (onFailure) {
          onFailure(msg);
        }
      }
    },
    [router]
  );

  return {
    isInitiating,
    isCheckoutOpen,
    isVerifying,
    error,
    openCheckout,
    resetPaymentState,
  };
};

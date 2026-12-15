"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import MarketplaceHeader from "@/components/headers/MarketplaceHeader";
import Footer from "@/components/Footer";
import Skeleton from "@/components/ui/Skeleton";
import { PaymentSuccessView } from "@/features/payments";

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId") || "";

  if (!orderId) {
    return (
      <div className="max-w-md mx-auto my-16 text-center px-4 text-slate-500">
        Missing or invalid order reference. Please check your account orders.
      </div>
    );
  }

  return <PaymentSuccessView orderId={orderId} />;
}

export default function PaymentSuccessPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50/50">
      <MarketplaceHeader />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="max-w-2xl mx-auto py-12 px-4 space-y-4">
              <Skeleton className="h-16 w-16 rounded-full mx-auto" />
              <Skeleton className="h-8 w-64 mx-auto" />
              <Skeleton className="h-64 rounded-2xl" />
            </div>
          }
        >
          <PaymentSuccessContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

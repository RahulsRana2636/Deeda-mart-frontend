"use client";

import React from "react";
import { CreditCard, Banknote, Smartphone, Building2 } from "lucide-react";
import type { PaymentMethod } from "../types/checkout.types";
import Badge from "@/components/ui/Badge";

interface CheckoutPaymentMethodProps {
  selectedMethod: PaymentMethod;
  onSelectMethod: (method: PaymentMethod) => void;
}

export const CheckoutPaymentMethod: React.FC<CheckoutPaymentMethodProps> = ({
  selectedMethod,
  onSelectMethod,
}) => {
  const methods = [
    {
      id: "cod" as PaymentMethod,
      title: "Cash on Delivery",
      description: "Pay with cash or UPI at your doorstep upon delivery",
      icon: Banknote,
      badge: "Popular",
    },
    {
      id: "upi" as PaymentMethod,
      title: "UPI (Google Pay, PhonePe, Paytm)",
      description: "Instant seamless transfer via any UPI app or QR code",
      icon: Smartphone,
      badge: "Instant",
    },
    {
      id: "card" as PaymentMethod,
      title: "Credit or Debit Card",
      description: "Visa, MasterCard, RuPay & American Express supported",
      icon: CreditCard,
    },
    {
      id: "netbanking" as PaymentMethod,
      title: "Net Banking",
      description: "Direct bank transfer from all major Indian banks",
      icon: Building2,
    },
  ];

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <CreditCard className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 leading-snug">
              Payment Method
            </h2>
            <p className="text-xs text-slate-500">
              Select how you would like to pay
            </p>
          </div>
        </div>
      </div>

      <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {methods.map((method) => {
          const isSelected = selectedMethod === method.id;
          const Icon = method.icon;

          return (
            <div
              key={method.id}
              onClick={() => onSelectMethod(method.id)}
              className={`relative cursor-pointer rounded-xl border p-4 transition-all flex flex-col justify-between ${
                isSelected
                  ? "border-indigo-600 bg-indigo-50/30 ring-2 ring-indigo-600/20 shadow-xs"
                  : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/50"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                        isSelected
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      <Icon size={16} />
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-slate-900">
                      {method.title}
                    </span>
                  </div>

                  {method.badge && (
                    <Badge variant="success" size="sm">
                      {method.badge}
                    </Badge>
                  )}
                </div>

                <p className="text-[11px] text-slate-500 leading-relaxed pl-10">
                  {method.description}
                </p>
              </div>

              <div className="mt-3 flex items-center justify-end">
                <div
                  className={`h-4 w-4 rounded-full border flex items-center justify-center transition-all ${
                    isSelected
                      ? "border-indigo-600 bg-indigo-600"
                      : "border-slate-300 bg-white"
                  }`}
                >
                  {isSelected && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-[11px] text-slate-500">
        All online payments are securely processed via Razorpay. Cash on Delivery is available for eligible addresses.
      </div>
    </div>
  );
};

export default CheckoutPaymentMethod;

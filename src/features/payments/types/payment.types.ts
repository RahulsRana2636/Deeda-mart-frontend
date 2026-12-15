export type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'wallet' | 'emi' | 'cod';

export interface InitiatePaymentRequest {
  orderId: string;
  paymentMethod?: PaymentMethod | null;
}

export interface InitiatePaymentData {
  paymentId: string;
  attemptId: string;
  gatewayOrderId: string;
  amount: number;       // In standard INR (e.g. 2849)
  currency: string;     // 'INR'
  keyId: string;        // Razorpay Public Key ID
  orderNumber: string;
  attemptNumber: number;
}

export interface InitiatePaymentResponse {
  success: boolean;
  message: string;
  data: InitiatePaymentData;
}

export interface VerifyPaymentRequest {
  orderId: string;
  gatewayOrderId: string;
  gatewayPaymentId: string;
  signature: string;
}

export interface VerifyPaymentData {
  success: boolean;
  orderId: string;
  paymentId: string;
  gatewayPaymentId: string;
  paymentStatus: string; // 'captured'
  orderStatus: string;   // 'placed'
  paymentMethod?: string | null;
  amount: number;
  message: string;
}

export interface VerifyPaymentResponse {
  success: boolean;
  message: string;
  data: VerifyPaymentData;
}

export interface AbortPaymentRequest {
  orderId: string;
  gatewayOrderId?: string;
}

export interface AbortPaymentData {
  success: boolean;
  orderId: string;
  paymentAttemptId: string | null;
  orderStatus: string;
  paymentStatus: string;
  attemptStatus: string;
  message: string;
}

export interface AbortPaymentResponse {
  success: boolean;
  message: string;
  data: AbortPaymentData;
}

export interface TimeoutPaymentRequest {
  orderId: string;
  gatewayOrderId?: string;
  failureCode?: string;
  failureMessage?: string;
}

export interface TimeoutPaymentData {
  success: boolean;
  orderId: string;
  paymentAttemptId: string | null;
  transactionId: string | null;
  refundId?: string | null;
  refundRequired?: boolean;
  orderStatus: string;
  paymentStatus: string;
  attemptStatus: string;
  message: string;
}

export interface TimeoutPaymentResponse {
  success: boolean;
  message: string;
  data: TimeoutPaymentData;
}

export interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

export interface RazorpayFailureResponse {
  error: {
    code: string;
    description: string;
    source: string;
    step: string;
    reason: string;
    metadata: {
      order_id?: string;
      payment_id?: string;
    };
  };
}

export interface RazorpayPrefill {
  name?: string;
  email?: string;
  contact?: string;
  method?: string;
}

export interface RazorpayCheckoutOptions {
  key: string;
  amount: number;         // In minor units (paise) for the Razorpay script
  currency: string;       // 'INR'
  name: string;           // 'Deeda-Mart'
  description?: string;
  image?: string;
  order_id: string;       // 'order_...'
  handler: (response: RazorpaySuccessResponse) => void;
  prefill?: RazorpayPrefill;
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
    confirm_close?: boolean;
    escape?: boolean;
    animation?: boolean;
  };
}

export interface RazorpayInstance {
  open: () => void;
  on: (event: string, callback: (response: any) => void) => void;
  close: () => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayInstance;
  }
}

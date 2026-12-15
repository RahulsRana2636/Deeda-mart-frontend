import React from 'react';
import {
  Clock,
  CheckCircle,
  Package,
  Truck,
  CheckCheck,
  XCircle,
  CreditCard,
  AlertCircle,
  Banknote,
  Smartphone,
  Building2,
  Wallet,
} from 'lucide-react';
import type { OrderStatus, PaymentStatus } from '../types/order.types';
import {
  getOrderStatusLabel,
  getPaymentStatusLabel,
  getPaymentMethodShortLabel,
} from '../utils/order.utils';

interface OrderStatusBadgeProps {
  status: OrderStatus | string;
  size?: 'sm' | 'md';
}

interface PaymentStatusBadgeProps {
  status: PaymentStatus | string;
  paymentMethod?: string | null;
  size?: 'sm' | 'md';
}

interface PaymentMethodBadgeProps {
  method?: string | null;
  size?: 'sm' | 'md';
}

export const OrderStatusBadge: React.FC<OrderStatusBadgeProps> = ({ status, size = 'sm' }) => {
  const label = getOrderStatusLabel(status);

  const getStyle = () => {
    switch (status) {
      case 'pending_payment':
      case 'pending':
        return {
          bg: 'bg-amber-50 text-amber-700 border-amber-200',
          icon: <Clock size={size === 'sm' ? 12 : 14} className="text-amber-500 shrink-0" />,
        };
      case 'placed':
      case 'accepted':
        return {
          bg: 'bg-blue-50 text-blue-700 border-blue-200',
          icon: <CheckCircle size={size === 'sm' ? 12 : 14} className="text-blue-500 shrink-0" />,
        };
      case 'processing':
        return {
          bg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          icon: <Package size={size === 'sm' ? 12 : 14} className="text-indigo-500 shrink-0" />,
        };
      case 'packed':
        return {
          bg: 'bg-violet-50 text-violet-700 border-violet-200',
          icon: <Package size={size === 'sm' ? 12 : 14} className="text-violet-500 shrink-0" />,
        };
      case 'ready_for_pickup':
        return {
          bg: 'bg-cyan-50 text-cyan-700 border-cyan-200',
          icon: <Clock size={size === 'sm' ? 12 : 14} className="text-cyan-600 shrink-0" />,
        };
      case 'partially_shipped':
      case 'shipped':
        return {
          bg: 'bg-purple-50 text-purple-700 border-purple-200',
          icon: <Truck size={size === 'sm' ? 12 : 14} className="text-purple-500 shrink-0" />,
        };
      case 'partially_delivered':
      case 'delivered':
        return {
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          icon: <CheckCheck size={size === 'sm' ? 12 : 14} className="text-emerald-500 shrink-0" />,
        };
      case 'rejected':
      case 'cancelled':
      case 'partially_cancelled':
      case 'payment_failed':
        return {
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          icon: <XCircle size={size === 'sm' ? 12 : 14} className="text-rose-500 shrink-0" />,
        };
      case 'returned':
      case 'partially_returned':
        return {
          bg: 'bg-amber-50 text-amber-700 border-amber-200',
          icon: <AlertCircle size={size === 'sm' ? 12 : 14} className="text-amber-500 shrink-0" />,
        };
      default:
        return {
          bg: 'bg-slate-100 text-slate-700 border-slate-200',
          icon: <Package size={size === 'sm' ? 12 : 14} className="text-slate-500 shrink-0" />,
        };
    }
  };

  const { bg, icon } = getStyle();
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm font-medium';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${bg} ${sizeClasses}`}
    >
      {icon}
      <span>{label}</span>
    </span>
  );
};

export const PaymentStatusBadge: React.FC<PaymentStatusBadgeProps> = ({
  status,
  paymentMethod,
  size = 'sm',
}) => {
  const label = getPaymentStatusLabel(status, paymentMethod);

  const getStyle = () => {
    switch (status) {
      case 'paid':
        return {
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          icon: <CreditCard size={size === 'sm' ? 12 : 14} className="text-emerald-500 shrink-0" />,
        };
      case 'unpaid':
      case 'authorized':
        return {
          bg: 'bg-amber-50 text-amber-700 border-amber-200',
          icon: <Clock size={size === 'sm' ? 12 : 14} className="text-amber-500 shrink-0" />,
        };
      case 'failed':
        return {
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          icon: <AlertCircle size={size === 'sm' ? 12 : 14} className="text-rose-500 shrink-0" />,
        };
      case 'refunded':
      case 'partially_refunded':
        return {
          bg: 'bg-slate-100 text-slate-700 border-slate-200',
          icon: <CreditCard size={size === 'sm' ? 12 : 14} className="text-slate-500 shrink-0" />,
        };
      default:
        return {
          bg: 'bg-slate-100 text-slate-700 border-slate-200',
          icon: <CreditCard size={size === 'sm' ? 12 : 14} className="text-slate-500 shrink-0" />,
        };
    }
  };

  const { bg, icon } = getStyle();
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm font-medium';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${bg} ${sizeClasses}`}
    >
      {icon}
      <span>{label}</span>
    </span>
  );
};

export const PaymentMethodBadge: React.FC<PaymentMethodBadgeProps> = ({
  method,
  size = 'sm',
}) => {
  if (!method) {
    return null;
  }

  const normalized = method.toLowerCase();
  const label = getPaymentMethodShortLabel(normalized);
  const iconSize = size === 'sm' ? 12 : 14;

  const getStyle = () => {
    switch (normalized) {
      case 'cod':
        return {
          bg: 'bg-amber-50 text-amber-800 border-amber-200',
          icon: <Banknote size={iconSize} className="text-amber-600 shrink-0" />,
        };
      case 'upi':
        return {
          bg: 'bg-sky-50 text-sky-700 border-sky-200',
          icon: <Smartphone size={iconSize} className="text-sky-600 shrink-0" />,
        };
      case 'card':
        return {
          bg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          icon: <CreditCard size={iconSize} className="text-indigo-600 shrink-0" />,
        };
      case 'netbanking':
        return {
          bg: 'bg-violet-50 text-violet-700 border-violet-200',
          icon: <Building2 size={iconSize} className="text-violet-600 shrink-0" />,
        };
      case 'wallet':
        return {
          bg: 'bg-teal-50 text-teal-700 border-teal-200',
          icon: <Wallet size={iconSize} className="text-teal-600 shrink-0" />,
        };
      default:
        return {
          bg: 'bg-slate-100 text-slate-700 border-slate-200',
          icon: <CreditCard size={iconSize} className="text-slate-500 shrink-0" />,
        };
    }
  };

  const { bg, icon } = getStyle();
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm font-medium';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${bg} ${sizeClasses}`}
    >
      {icon}
      <span>{label}</span>
    </span>
  );
};

export default OrderStatusBadge;

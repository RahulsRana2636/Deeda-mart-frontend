'use client';

import React, { useState, useEffect } from 'react';
import { X, Mail, Lock, User, Store, ArrowRight, AlertCircle, Gift } from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import Button from '@/components/ui/Button';

export function getPostLoginDestination(
  role: string,
  redirectTo?: string | null,
  currentPathname?: string
): string | null {
  const safeRedirect =
    redirectTo &&
    redirectTo.startsWith('/') &&
    !redirectTo.startsWith('//') &&
    !redirectTo.startsWith('/login')
      ? redirectTo
      : null;

  if (safeRedirect) {
    if (safeRedirect.startsWith('/admin')) {
      if (role === 'admin') return safeRedirect;
    } else if (safeRedirect.startsWith('/shopkeeper')) {
      if (role === 'shopkeeper' || role === 'admin') return safeRedirect;
    } else {
      return safeRedirect;
    }
  }

  if (role === 'admin') return '/admin';
  if (role === 'shopkeeper') return '/shopkeeper';
  if (currentPathname === '/cart') return null;
  return '/';
}

interface AuthCardProps {
  mode?: 'modal' | 'page';
  onClose?: () => void;
  redirectTo?: string | null;
}

const AuthCard: React.FC<AuthCardProps> = ({ mode = 'modal', onClose, redirectTo }) => {
  const initialRefCode =
    typeof window !== 'undefined'
      ? (new URLSearchParams(window.location.search).get('ref') || '').trim().toUpperCase()
      : '';
  const [isLogin, setIsLogin] = useState(!initialRefCode);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    referralCode: initialRefCode,
  });

  const { login, register, loading, error, user } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!user) return;
    const destination = getPostLoginDestination(user.role, redirectTo, pathname);
    if (destination) {
      if (mode === 'page') {
        router.replace(destination);
      } else {
        router.push(destination);
      }
    }
    onClose?.();
  }, [user, router, pathname, redirectTo, mode, onClose]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLogin) {
      await login({ email: formData.email, password: formData.password });
    } else {
      await register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        ...(formData.referralCode.trim()
          ? { referralCode: formData.referralCode.trim().toUpperCase() }
          : {}),
      });
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-md border border-slate-200 overflow-hidden relative">
      {/* Header */}
      <div className="p-6 pb-4 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold">
            <Store size={18} />
          </div>
          <div>
            <h2 className="font-bold text-base text-slate-900 leading-tight">Deeda-Mart</h2>
            <p className="text-[11px] text-slate-500">Universal Commerce Platform</p>
          </div>
        </div>
        {mode === 'modal' && onClose && (
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Tab Switcher */}
      <div className="px-6 pt-4">
        <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg text-xs font-semibold text-slate-600">
          <button
            type="button"
            onClick={() => setIsLogin(true)}
            className={`py-2 rounded-md transition-all cursor-pointer ${
              isLogin
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setIsLogin(false)}
            className={`py-2 rounded-md transition-all cursor-pointer ${
              !isLogin
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Create Account
          </button>
        </div>
      </div>

      {/* Form Body */}
      <div className="p-6 pt-4">
        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2.5 text-xs text-rose-700">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  className="w-full h-10 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-lg focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                  placeholder="e.g. Alex Morgan"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Email Address <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                required
                className="w-full h-10 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-lg focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                placeholder="name@business.com"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700">
                Password <span className="text-rose-500">*</span>
              </label>
              {isLogin && (
                <span className="text-[11px] text-indigo-600 hover:text-indigo-700 cursor-pointer">
                  Forgot password?
                </span>
              )}
            </div>
            <div className="relative">
              <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                required
                minLength={6}
                className="w-full h-10 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-lg focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                placeholder="At least 6 characters"
              />
            </div>
          </div>

          {!isLogin && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Referral Code <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <div className="relative">
                <Gift size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  name="referralCode"
                  value={formData.referralCode}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      referralCode: e.target.value.toUpperCase(),
                    }))
                  }
                  className="w-full h-10 pl-9 pr-3 text-xs font-mono uppercase bg-white border border-slate-300 rounded-lg focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                  placeholder="e.g. REF-AB12CD34"
                />
              </div>
            </div>
          )}

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={loading}
              icon={<ArrowRight size={14} />}
              iconPosition="right"
              className="w-full"
            >
              {isLogin ? 'Sign In to Marketplace' : 'Create Customer Account'}
            </Button>
          </div>
        </form>

        <p className="mt-4 text-[11px] text-slate-500 text-center leading-relaxed">
          By accessing Deeda-Mart, you agree to our{' '}
          <span className="text-slate-700 font-medium underline cursor-pointer">Terms of Service</span> and{' '}
          <span className="text-slate-700 font-medium underline cursor-pointer">Privacy Notice</span>.
        </p>
      </div>
    </div>
  );
};

export default AuthCard;

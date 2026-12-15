'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import AuthCard from '@/components/AuthCard';
import Loader from '@/components/Loader';

const LoginPageContent: React.FC = () => {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect');

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md space-y-4">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Back to Marketplace</span>
          </Link>
        </div>

        <AuthCard mode="page" redirectTo={redirectTo} />
      </div>
    </div>
  );
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <Loader label="Loading sign in..." />
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}

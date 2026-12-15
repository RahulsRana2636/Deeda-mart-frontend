'use client';

import React, { useEffect } from 'react';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { usePathname, useRouter } from 'next/navigation';
import Loader from '@/components/Loader';

interface RoleGuardProps {
  children: React.ReactNode;
  allowedRoles: string[];
  loadingLabel?: string;
}

const RoleGuard: React.FC<RoleGuardProps> = ({
  children,
  allowedRoles,
  loadingLabel = 'Checking merchant permissions...',
}) => {
  const { user, isInitialized, loading, isLoggingOut } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isInitialized || loading) return;

    if (!user) {
      if (isLoggingOut) return;
      const loginUrl = pathname
        ? `/login?redirect=${encodeURIComponent(pathname)}`
        : '/login';
      router.replace(loginUrl);
      return;
    }

    if (!allowedRoles.includes(user.role)) {
      router.replace('/');
    }
  }, [user, isInitialized, loading, isLoggingOut, router, pathname, allowedRoles]);

  if (loading || !isInitialized) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <Loader label={loadingLabel} />
      </div>
    );
  }

  if (!user || !allowedRoles.includes(user.role)) {
    return null;
  }

  return <>{children}</>;
};

export default RoleGuard;

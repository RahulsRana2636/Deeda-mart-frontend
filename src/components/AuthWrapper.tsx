'use client';
 
import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { registerAuthNavigator, useAuthStore } from '@/features/auth/store/useAuthStore';
import { useCartStore } from '@/features/cart/store/useCartStore';
import { useEngagementStore } from '@/features/engagement/store/useEngagementStore';
import { useSearchStore } from '@/features/search/store/useSearchStore';
import { NotificationSocketProvider } from '@/features/notifications';
import AuthModal from '@/components/AuthModal';

const AuthWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter();
  const { checkAuth, user, isAuthModalOpen, closeAuthModal } = useAuthStore();

  useEffect(() => {
    registerAuthNavigator((path) => router.replace(path));
    return () => registerAuthNavigator(null);
  }, [router]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (user) {
      void useCartStore.getState().fetchCart();
      void useEngagementStore.getState().syncOnLogin();
      void useSearchStore.getState().syncOnLogin();
    }
  }, [user]);

  return (
    <>
      <NotificationSocketProvider />
      {children}
      {isAuthModalOpen && <AuthModal onClose={closeAuthModal} />}
    </>
  );
};

export default AuthWrapper;

'use client';

import React from 'react';
import RoleGuard from '@/components/RoleGuard';

const ADMIN_ROLES = ['admin'];

const AdminGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <RoleGuard
      allowedRoles={ADMIN_ROLES}
      loadingLabel="Verifying administrator session..."
    >
      {children}
    </RoleGuard>
  );
};

export default AdminGuard;

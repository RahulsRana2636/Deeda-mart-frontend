'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';

interface AdminFormShellProps {
  title: string;
  subtitle: string;
  backUrl: string;
  children: React.ReactNode;
}

const AdminFormShell: React.FC<AdminFormShellProps> = ({ title, subtitle, backUrl, children }) => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title={title}
        description={subtitle}
        breadcrumbs={[
          { label: 'Console', href: backUrl },
          { label: title }
        ]}
        actions={
          <Link href={backUrl}>
            <Button size="sm" variant="outline" icon={<ArrowLeft size={14} />}>
              Back to List
            </Button>
          </Link>
        }
      />

      <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs">
        {children}
      </div>
    </div>
  );
};

export default AdminFormShell;

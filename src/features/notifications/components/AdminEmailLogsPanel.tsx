'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Mail, RefreshCw } from 'lucide-react';
import { toast } from 'react-toastify';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import DataTable, { type Column } from '@/components/ui/DataTable';
import EmptyState from '@/components/ui/EmptyState';
import { notificationApi } from '../services/notificationApi';
import type {
  EmailDeliveryLog,
  NotificationPagination,
} from '../types/notification.types';
import { formatRelativeTime } from '../utils/notificationFormatting';

const STATUS_BADGE_VARIANT: Record<
  EmailDeliveryLog['status'],
  'success' | 'danger' | 'warning' | 'info' | 'default'
> = {
  sent: 'success',
  failed: 'danger',
  dead_letter: 'danger',
  processing: 'info',
  pending: 'warning',
};

export const AdminEmailLogsPanel: React.FC = () => {
  const [logs, setLogs] = useState<EmailDeliveryLog[]>([]);
  const [pagination, setPagination] = useState<NotificationPagination>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [statusFilter, setStatusFilter] = useState('');
  const [recipientSearch, setRecipientSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(recipientSearch);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [recipientSearch]);

  const loadEmailLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await notificationApi.getAdminEmailLogs({
        page,
        limit,
        status: statusFilter || undefined,
        recipientEmail: debouncedSearch || undefined,
      });
      setLogs(res.logs);
      setPagination(res.pagination);
    } catch {
      toast.error('Failed to load email delivery logs.');
    } finally {
      setLoading(false);
    }
  }, [page, limit, statusFilter, debouncedSearch]);

  useEffect(() => {
    void loadEmailLogs();
  }, [loadEmailLogs]);

  const handleRetryLog = async (id: string) => {
    setRetryingId(id);
    try {
      await notificationApi.retryAdminEmailLog(id);
      toast.success('Email retry triggered.');
      await loadEmailLogs();
    } catch {
      toast.error('Retry failed.');
    } finally {
      setRetryingId(null);
    }
  };

  const columns: Column<EmailDeliveryLog>[] = [
    {
      key: 'eventName',
      header: 'Event',
      render: (log) => (
        <div className="space-y-0.5">
          <p className="font-medium text-slate-800">{log.eventName}</p>
          <p className="text-[11px] text-slate-400">{formatRelativeTime(log.createdAt)}</p>
        </div>
      ),
    },
    {
      key: 'recipientEmail',
      header: 'Recipient',
      render: (log) => (
        <div className="space-y-0.5">
          <p className="text-slate-700">{log.recipientEmail}</p>
          <p className="text-[10px] uppercase tracking-wider text-slate-400">
            {log.recipientRole}
          </p>
        </div>
      ),
    },
    {
      key: 'subject',
      header: 'Subject',
      render: (log) => (
        <div className="max-w-xs space-y-0.5">
          <p className="text-slate-700 truncate" title={log.subject}>
            {log.subject}
          </p>
          {log.lastError && (
            <p className="text-[11px] text-rose-600 truncate" title={log.lastError}>
              {log.lastError}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (log) => (
        <div className="flex items-center gap-1.5">
          <Badge size="sm" variant={STATUS_BADGE_VARIANT[log.status] || 'default'}>
            {log.status}
          </Badge>
          <span className="text-[11px] text-slate-400">
            ({log.attempts}/{log.maxAttempts})
          </span>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      render: (log) =>
        log.status === 'failed' || log.status === 'dead_letter' ? (
          <Button
            size="sm"
            variant="ghost"
            loading={retryingId === log.id}
            onClick={() => void handleRetryLog(log.id)}
          >
            Retry
          </Button>
        ) : (
          <span className="text-[11px] text-slate-400">—</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Email Notification Delivery Logs</h3>
          <p className="text-xs text-slate-500">
            Audit outbound SMTP deliveries, inspect failures, and retry failed jobs.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          loading={loading}
          onClick={() => void loadEmailLogs()}
          icon={<RefreshCw size={13} />}
        >
          Refresh Logs
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={logs}
        loading={loading}
        searchPlaceholder="Search by recipient email..."
        searchValue={recipientSearch}
        onSearchChange={setRecipientSearch}
        filters={
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter email logs by status"
            className="h-8 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-700 font-medium focus:bg-white focus:border-indigo-500 focus:outline-none cursor-pointer"
          >
            <option value="">All Statuses</option>
            <option value="sent">Sent</option>
            <option value="failed">Failed</option>
            <option value="dead_letter">Dead Letter</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
          </select>
        }
        pagination={{
          currentPage: pagination.page,
          totalPages: pagination.totalPages,
          totalItems: pagination.total,
          limit,
          onPageChange: (nextPage) => setPage(nextPage),
          onLimitChange: (nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          },
        }}
        emptyState={
          <EmptyState
            icon={Mail}
            title="No email logs found"
            description={
              statusFilter || debouncedSearch
                ? 'Try clearing your status filter or recipient search.'
                : 'Outbound email notification logs will appear here once dispatched.'
            }
          />
        }
      />
    </div>
  );
};

export default AdminEmailLogsPanel;

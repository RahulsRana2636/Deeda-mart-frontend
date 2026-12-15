'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, RotateCw, Layers } from 'lucide-react';
import { toast } from 'react-toastify';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import DataTable, { type Column } from '@/components/ui/DataTable';
import { adminMarketplaceApi } from '@/features/admin/services/adminMarketplaceApi';
import type { NotificationOutboxJob } from '@/features/admin/types/adminMarketplace.types';
import { formatRelativeTime } from '../utils/notificationFormatting';

const STATUS_VARIANTS: Record<
  NotificationOutboxJob['status'],
  'success' | 'danger' | 'warning' | 'info' | 'default'
> = {
  completed: 'success',
  failed: 'danger',
  dead_letter: 'danger',
  processing: 'info',
  pending: 'warning',
};

export const AdminOutboxPanel: React.FC = () => {
  const [jobs, setJobs] = useState<NotificationOutboxJob[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminMarketplaceApi.listNotificationOutbox({
        status: statusFilter !== 'all' ? statusFilter : undefined,
        eventName: search.trim() || undefined,
        page,
        limit: 20,
      });
      setJobs(res.items || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch {
      toast.error('Failed to load notification outbox queue.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, page]);

  useEffect(() => {
    void loadJobs();
  }, [loadJobs]);

  const handleRetry = async (jobId: string) => {
    setRetryingId(jobId);
    try {
      await adminMarketplaceApi.retryNotificationOutboxJob(jobId);
      toast.success('Outbox job requeued and processed.');
      await loadJobs();
    } catch {
      toast.error('Failed to requeue outbox job.');
    } finally {
      setRetryingId(null);
    }
  };

  const columns: Column<NotificationOutboxJob>[] = [
    {
      key: 'eventName',
      header: 'Domain Event',
      render: (job) => (
        <div>
          <p className="font-semibold text-slate-900">{job.eventName}</p>
          <p className="text-[11px] text-slate-400">{formatRelativeTime(job.createdAt)}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (job) => (
        <div>
          <Badge variant={STATUS_VARIANTS[job.status]} size="sm" dot>
            {job.status.toUpperCase()}
          </Badge>
          {job.lastError && (
            <p className="text-[10px] text-rose-600 mt-0.5 truncate max-w-[220px]" title={job.lastError}>
              {job.lastError}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'attempts',
      header: 'Attempts',
      render: (job) => (
        <span className="text-xs text-slate-600">
          {job.attempts} / {job.maxAttempts}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: (job) =>
        job.status === 'failed' || job.status === 'dead_letter' ? (
          <Button
            size="sm"
            variant="outline"
            loading={retryingId === job.id}
            onClick={() => void handleRetry(job.id)}
            icon={<RotateCw size={12} />}
          >
            Requeue
          </Button>
        ) : (
          <span className="text-[11px] text-slate-400">—</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
        <div className="flex items-center gap-2">
          <Layers size={16} className="text-indigo-600" />
          <div>
            <h3 className="text-sm font-bold text-slate-900">Notification Outbox & Dead-Letter Queue</h3>
            <p className="text-xs text-slate-500">Monitor asynchronous event dispatches and retry failed notification jobs.</p>
          </div>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => void loadJobs()}
          icon={<RefreshCw size={13} className={loading ? 'animate-spin' : ''} />}
        >
          Refresh
        </Button>
      </div>

      <DataTable<NotificationOutboxJob>
        columns={columns}
        data={jobs}
        loading={loading}
        searchPlaceholder="Filter by event name..."
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        filters={
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-8 px-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 font-medium"
          >
            <option value="all">All Statuses</option>
            <option value="dead_letter">Dead Letter</option>
            <option value="failed">Failed</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
          </select>
        }
        pagination={{
          currentPage: page,
          totalPages,
          totalItems: total,
          limit: 20,
          onPageChange: setPage,
        }}
      />
    </div>
  );
};

export default AdminOutboxPanel;

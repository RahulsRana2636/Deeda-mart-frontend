'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  Store,
  CheckCircle2,
  XCircle,
  Eye,
  FileText,
  RefreshCw,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import DataTable, { type Column } from '@/components/ui/DataTable';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { getApiErrorMessage } from '@/lib/api-client';
import { adminMarketplaceApi } from '@/features/admin/services/adminMarketplaceApi';
import type {
  ShopVerificationItem,
  ShopVerificationLog,
  ShopVerificationStatus,
} from '@/features/admin/types/adminMarketplace.types';
import { formatDate } from '@/lib/data-normalizers';

const STATUS_TABS: Array<{ label: string; value: string }> = [
  { label: 'Pending & Review', value: 'pending,under_review' },
  { label: 'Verified', value: 'verified' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Suspended', value: 'suspended' },
  { label: 'All Shops', value: 'all' },
];

export const AdminShopVerificationView: React.FC = () => {
  const [shops, setShops] = useState<ShopVerificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState('pending,under_review');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [inspectTarget, setInspectTarget] = useState<ShopVerificationItem | null>(null);
  const [logs, setLogs] = useState<ShopVerificationLog[]>([]);
  const [decision, setDecision] = useState<ShopVerificationStatus>('verified');
  const [notes, setNotes] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminMarketplaceApi.listShopVerificationQueue({
        status: statusTab,
        search: search.trim() || undefined,
        page,
        limit,
      });
      setShops(res.items || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch {
      toast.error('Failed to load shop verification queue.');
    } finally {
      setLoading(false);
    }
  }, [statusTab, search, page, limit]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const openInspector = async (shop: ShopVerificationItem, defaultDecision?: ShopVerificationStatus) => {
    setInspectTarget(shop);
    setDecision(defaultDecision || (shop.verification_status === 'verified' ? 'suspended' : 'verified'));
    setNotes(shop.verification_notes || '');
    setReason(shop.rejection_reason || '');
    try {
      const history = await adminMarketplaceApi.getShopVerificationLogs(shop.id);
      setLogs(history);
    } catch {
      setLogs([]);
    }
  };

  const handleSubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectTarget) return;
    if ((decision === 'rejected' || decision === 'suspended') && !reason.trim()) {
      toast.error('A rejection or suspension reason is required.');
      return;
    }

    setSubmitting(true);
    try {
      await adminMarketplaceApi.verifyShop(inspectTarget.id, {
        decision,
        notes: notes.trim() || undefined,
        reason: reason.trim() || undefined,
      });
      toast.success(`Shop "${inspectTarget.name}" marked as ${decision}.`);
      setInspectTarget(null);
      await loadQueue();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Failed to update shop verification.'));
    } finally {
      setSubmitting(false);
    }
  };

  const getBadgeVariant = (st: string): 'success' | 'warning' | 'danger' | 'info' | 'default' => {
    if (st === 'verified') return 'success';
    if (st === 'under_review') return 'info';
    if (st === 'pending') return 'warning';
    return 'danger';
  };

  const columns: Column<ShopVerificationItem>[] = [
    {
      key: 'name',
      header: 'Storefront',
      render: (item) => (
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-md bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
            <Store size={15} className="text-indigo-600" />
          </div>
          <div>
            <p className="font-semibold text-slate-900">{item.name}</p>
            <p className="text-[11px] text-slate-500">{item.legal_name || item.category || 'Retail'}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'owner',
      header: 'Shopkeeper',
      render: (item) => (
        <div className="text-xs">
          <p className="font-medium text-slate-800">{item.owner_name || 'Merchant'}</p>
          <p className="text-[11px] text-slate-500">{item.owner_email || item.owner_id.slice(0, 8)}</p>
        </div>
      ),
    },
    {
      key: 'kyc',
      header: 'Tax & KYC Details',
      render: (item) => (
        <div className="text-[11px] space-y-0.5 text-slate-600">
          <p>GSTIN: <span className="font-mono font-medium text-slate-800">{item.gstin || 'Unregistered'}</span></p>
          <p>PAN: <span className="font-mono">{item.pan || '—'}</span> · Docs: {(item.kyc_documents || []).length}</p>
        </div>
      ),
    },
    {
      key: 'verification_status',
      header: 'Verification Status',
      render: (item) => (
        <Badge variant={getBadgeVariant(item.verification_status)} size="sm" dot>
          {item.verification_status.replace('_', ' ').toUpperCase()}
        </Badge>
      ),
    },
    {
      key: 'created_at',
      header: 'Submitted',
      render: (item) => <span className="text-[11px] text-slate-500">{formatDate(item.created_at, '—')}</span>,
    },
    {
      key: 'actions',
      header: 'Review',
      align: 'right',
      render: (item) => (
        <div className="flex items-center justify-end gap-1">
          <button
            onClick={() => void openInspector(item)}
            className="p-1.5 rounded text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"
            title="Inspect KYC & review"
          >
            <Eye size={14} />
          </button>
          {item.verification_status !== 'verified' && (
            <button
              onClick={() => void openInspector(item, 'verified')}
              className="p-1.5 rounded text-emerald-600 hover:bg-emerald-50 cursor-pointer"
              title="Approve verification"
            >
              <CheckCircle2 size={14} />
            </button>
          )}
          {item.verification_status !== 'rejected' && (
            <button
              onClick={() => void openInspector(item, 'rejected')}
              className="p-1.5 rounded text-rose-600 hover:bg-rose-50 cursor-pointer"
              title="Reject verification"
            >
              <XCircle size={14} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Shop Verification & KYC Governance"
        description="Verify merchant GSTIN, PAN, business registration, and KYC documents before activating storefronts."
        breadcrumbs={[
          { label: 'Console', href: '/admin' },
          { label: 'Shops', href: '/admin/shops' },
          { label: 'Verification' },
        ]}
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={() => void loadQueue()}
            icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
          >
            Refresh Queue
          </Button>
        }
      />

      <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200 w-fit">
        {STATUS_TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => {
              setStatusTab(t.value);
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              statusTab === t.value
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <DataTable<ShopVerificationItem>
        columns={columns}
        data={shops}
        loading={loading}
        searchPlaceholder="Search by shop name, GSTIN, PAN, or location..."
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        pagination={{
          currentPage: page,
          totalPages,
          totalItems: total,
          limit,
          onPageChange: setPage,
          onLimitChange: (l) => {
            setLimit(l);
            setPage(1);
          },
        }}
      />

      {inspectTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <ShieldCheck size={18} className="text-indigo-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Verify Shop: {inspectTarget.name}</h3>
                  <p className="text-xs text-slate-500">
                    Owner: {inspectTarget.owner_name || inspectTarget.owner_email}
                  </p>
                </div>
              </div>
              <button onClick={() => setInspectTarget(null)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-5 overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                <p><span className="font-semibold text-slate-600">Legal Name:</span> {inspectTarget.legal_name || '—'}</p>
                <p><span className="font-semibold text-slate-600">GST Reg Type:</span> {inspectTarget.gst_registration_type || 'unregistered'}</p>
                <p><span className="font-semibold text-slate-600">GSTIN:</span> <span className="font-mono">{inspectTarget.gstin || '—'}</span></p>
                <p><span className="font-semibold text-slate-600">PAN:</span> <span className="font-mono">{inspectTarget.pan || '—'}</span></p>
                <p className="sm:col-span-2"><span className="font-semibold text-slate-600">Registered Address:</span> {inspectTarget.registered_address || inspectTarget.location || '—'} {inspectTarget.pincode ? `(${inspectTarget.pincode})` : ''}</p>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 mb-2">Submitted KYC Documents</h4>
                {(inspectTarget.kyc_documents || []).length === 0 ? (
                  <p className="text-slate-500 italic">No external KYC documents attached yet.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(inspectTarget.kyc_documents || []).map((doc, idx) => (
                      <a
                        key={idx}
                        href={doc.url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2.5 rounded-lg border border-slate-200 hover:border-indigo-300 flex items-center gap-2 text-indigo-600 font-medium"
                      >
                        <FileText size={14} />
                        <span className="truncate">{doc.label || doc.type}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>

              <form onSubmit={handleSubmitVerification} className="space-y-3 border-t border-slate-200 pt-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Verification Decision</label>
                    <select
                      value={decision}
                      onChange={(e) => setDecision(e.target.value as ShopVerificationStatus)}
                      className="w-full h-9 px-3 border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="verified">Approve & Verify Storefront</option>
                      <option value="under_review">Mark Under Review</option>
                      <option value="rejected">Reject Verification</option>
                      <option value="suspended">Suspend Storefront</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Internal Reviewer Notes</label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Optional compliance notes..."
                      className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                {(decision === 'rejected' || decision === 'suspended') && (
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      Reason (Shared with Seller) <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      rows={2}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Explain missing KYC documents or policy issue..."
                      className="w-full p-2.5 border border-slate-300 rounded-lg"
                      required
                    />
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setInspectTarget(null)}>
                    Close
                  </Button>
                  <Button type="submit" variant="primary" size="sm" loading={submitting}>
                    Apply Decision
                  </Button>
                </div>
              </form>

              {logs.length > 0 && (
                <div className="border-t border-slate-200 pt-4">
                  <h4 className="font-bold text-slate-900 mb-2">Verification Audit History</h4>
                  <div className="space-y-2">
                    {logs.map((l) => (
                      <div key={l.id} className="p-2.5 rounded bg-slate-50 border border-slate-200 flex justify-between gap-2">
                        <div>
                          <span className="font-semibold text-slate-800">
                            {l.previous_status || 'init'} → {l.new_status}
                          </span>
                          {(l.reason || l.notes) && (
                            <p className="text-slate-600 mt-0.5">{l.reason || l.notes}</p>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 shrink-0">{formatDate(l.created_at, '—')}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminShopVerificationView;

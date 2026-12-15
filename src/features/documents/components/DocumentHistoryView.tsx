'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  FileText,
  FileDown,
  Eye,
  Mail,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { documentApi } from '../services/documentApi';
import type { DocumentRecord, DocumentType } from '../types/document.types';
import { DOCUMENT_TYPE_META, DocumentViewerModal } from './DocumentViewerModal';

interface DocumentHistoryViewProps {
  roleScope: 'customer' | 'shopkeeper' | 'admin';
}

export const DocumentHistoryView: React.FC<DocumentHistoryViewProps> = ({ roleScope }) => {
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [documentType, setDocumentType] = useState<DocumentType | 'all'>('all');
  const [financialYear, setFinancialYear] = useState<string>('');
  const [search, setSearch] = useState('');
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [emailingId, setEmailingId] = useState<string | null>(null);

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await documentApi.listDocuments({
        page,
        limit: 12,
        documentType,
        ...(financialYear.trim() ? { financialYear: financialYear.trim() } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      setDocuments(res.documents);
      setTotal(res.pagination.total);
      setTotalPages(res.pagination.totalPages);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to load documents.');
    } finally {
      setLoading(false);
    }
  }, [page, documentType, financialYear, search]);

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments]);

  const handleDownload = async (doc: DocumentRecord) => {
    setDownloadingId(doc.id);
    try {
      await documentApi.downloadDocumentPdf(doc.id, doc.documentNumber);
      toast.success(`Downloaded ${doc.documentNumber}.pdf`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Download failed.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleEmail = async (doc: DocumentRecord) => {
    setEmailingId(doc.id);
    try {
      const res = await documentApi.resendDocumentEmail(doc.id);
      toast.success(`Sent to ${res.recipientEmail}`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Email dispatch failed.');
    } finally {
      setEmailingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between shadow-xs">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search doc #, seller, or buyer..."
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              className="w-full h-9 pl-8 pr-3 text-xs border border-slate-300 rounded-lg focus:border-indigo-600 outline-none"
            />
          </div>

          <select
            value={documentType}
            onChange={(e) => {
              setPage(1);
              setDocumentType(e.target.value as DocumentType | 'all');
            }}
            className="h-9 px-3 text-xs border border-slate-300 rounded-lg bg-white focus:border-indigo-600 outline-none cursor-pointer"
          >
            <option value="all">All Document Types</option>
            <option value="seller_tax_invoice">Tax Invoices</option>
            <option value="seller_bill_of_supply">Bills of Supply</option>
            <option value="seller_retail_invoice">Retail Invoices</option>
            <option value="payment_receipt">Payment Receipts</option>
            <option value="credit_note">Credit Notes</option>
            <option value="refund_receipt">Refund Receipts</option>
            <option value="order_summary">Order Summaries</option>
          </select>

          <select
            value={financialYear}
            onChange={(e) => {
              setPage(1);
              setFinancialYear(e.target.value);
            }}
            className="h-9 px-3 text-xs border border-slate-300 rounded-lg bg-white focus:border-indigo-600 outline-none cursor-pointer"
          >
            <option value="">All Financial Years</option>
            <option value="2627">FY 2026-27</option>
            <option value="2526">FY 2025-26</option>
          </select>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={() => void loadDocuments()}
          icon={<RefreshCw size={13} />}
        >
          Refresh ({total})
        </Button>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-10 text-center text-xs text-slate-500">Loading document history...</div>
        ) : documents.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={FileText}
              title="No Documents Found"
              description="Invoices, payment receipts, and credit notes will appear here as orders and refunds are processed."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="py-3 px-4">Document #</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">
                    {roleScope === 'customer' ? 'Issued By' : 'Issuer / Recipient'}
                  </th>
                  <th className="py-3 px-4">Order Ref</th>
                  <th className="py-3 px-4 text-right">Taxable</th>
                  <th className="py-3 px-4 text-right">GST</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4">Issued</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {documents.map((doc) => {
                  const meta = DOCUMENT_TYPE_META[doc.documentType] || {
                    label: doc.documentType,
                    tone: 'bg-slate-100 text-slate-700 border-slate-200',
                  };
                  return (
                    <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">
                        {doc.documentNumber}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${meta.tone}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-800">{doc.issuerName}</div>
                        <div className="text-[11px] text-slate-500">
                          {roleScope === 'customer'
                            ? doc.issuerGstin || 'Marketplace / Seller'
                            : `To: ${doc.recipientName}${doc.recipientGstin ? ` (${doc.recipientGstin})` : ''}`}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {doc.orderId && doc.snapshotData?.orderNumber ? (
                          roleScope === 'customer' ? (
                            <Link
                              href={`/orders/${doc.orderId}`}
                              className="text-indigo-600 hover:underline font-medium"
                            >
                              #{doc.snapshotData.orderNumber}
                            </Link>
                          ) : (
                            <span className="font-mono text-slate-700">
                              #{doc.snapshotData.orderNumber}
                            </span>
                          )
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-600">
                        ₹{doc.taxableAmount.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-600">
                        ₹{doc.totalTaxAmount.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900">
                        ₹{doc.grandTotalAmount.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                        {new Date(doc.issuedAt).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedDocId(doc.id)}
                            icon={<Eye size={12} />}
                          >
                            View
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            loading={emailingId === doc.id}
                            onClick={() => handleEmail(doc)}
                            icon={<Mail size={12} />}
                          >
                            Email
                          </Button>
                          <Button
                            size="sm"
                            loading={downloadingId === doc.id}
                            onClick={() => handleDownload(doc)}
                            icon={<FileDown size={12} />}
                          >
                            PDF
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600 bg-slate-50/50">
            <span>
              Page {page} of {totalPages} ({total} documents)
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                icon={<ChevronLeft size={13} />}
              >
                Prev
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                icon={<ChevronRight size={13} />}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      <DocumentViewerModal
        documentId={selectedDocId}
        onClose={() => setSelectedDocId(null)}
      />
    </div>
  );
};

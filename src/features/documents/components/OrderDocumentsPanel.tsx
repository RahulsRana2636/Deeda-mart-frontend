'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { FileText, FileDown, Eye, Mail, Receipt, RefreshCw } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '@/components/ui/Button';
import { documentApi } from '../services/documentApi';
import type { DocumentRecord } from '../types/document.types';
import { DOCUMENT_TYPE_META, DocumentViewerModal } from './DocumentViewerModal';

interface OrderDocumentsPanelProps {
  orderId: string;
}

export const OrderDocumentsPanel: React.FC<OrderDocumentsPanelProps> = ({ orderId }) => {
  const [docs, setDocs] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [emailingId, setEmailingId] = useState<string | null>(null);

  const fetchDocs = useCallback(async () => {
    setLoading(true);
    try {
      const list = await documentApi.getOrderDocuments(orderId);
      setDocs(list);
    } catch {
      setDocs([]);
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    if (orderId) void fetchDocs();
  }, [orderId, fetchDocs]);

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
      toast.success(`Sent ${doc.documentNumber} to ${res.recipientEmail}`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Email failed.');
    } finally {
      setEmailingId(null);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Receipt size={17} className="text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">
            Invoices, Receipts & Credit Notes
          </h3>
        </div>
        <button
          onClick={() => void fetchDocs()}
          className="text-xs font-medium text-slate-500 hover:text-indigo-600 inline-flex items-center gap-1 cursor-pointer"
          title="Refresh order documents"
        >
          <RefreshCw size={12} />
          Refresh
        </button>
      </div>

      {loading ? (
        <p className="text-xs text-slate-500 py-2">Loading official documents...</p>
      ) : docs.length === 0 ? (
        <p className="text-xs text-slate-500 py-2">
          Order summary, payment receipt, and per-seller GST invoices appear here automatically as payment is confirmed and packages are packed/dispatched.
        </p>
      ) : (
        <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
          {docs.map((doc) => {
            const meta = DOCUMENT_TYPE_META[doc.documentType] || {
              label: doc.documentType,
              tone: 'bg-slate-100 text-slate-700 border-slate-200',
            };
            return (
              <div
                key={doc.id}
                className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white hover:bg-slate-50/70 transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <FileText size={14} className="text-slate-400 shrink-0" />
                    <span className="text-xs font-bold text-slate-900 font-mono">
                      {doc.documentNumber}
                    </span>
                    <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${meta.tone}`}>
                      {meta.label}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    {doc.issuerName}
                    {doc.issuerGstin ? ` • GSTIN ${doc.issuerGstin}` : ''} • ₹
                    {doc.grandTotalAmount.toFixed(2)}
                    {doc.totalTaxAmount > 0 ? ` (incl. ₹${doc.totalTaxAmount.toFixed(2)} GST)` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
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
              </div>
            );
          })}
        </div>
      )}

      <DocumentViewerModal
        documentId={selectedDocId}
        onClose={() => setSelectedDocId(null)}
      />
    </div>
  );
};

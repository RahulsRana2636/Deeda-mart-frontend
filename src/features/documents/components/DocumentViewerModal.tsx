'use client';

import React, { useEffect, useState } from 'react';
import {
  X,
  FileDown,
  Mail,
  ShieldCheck,
  Clock,
  Printer,
  FileText,
} from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '@/components/ui/Button';
import { documentApi } from '../services/documentApi';
import type { DocumentEventItem, DocumentRecord } from '../types/document.types';

interface DocumentViewerModalProps {
  documentId: string | null;
  onClose: () => void;
}

export const DOCUMENT_TYPE_META: Record<
  string,
  { label: string; tone: string }
> = {
  seller_tax_invoice: {
    label: 'Tax Invoice',
    tone: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  seller_bill_of_supply: {
    label: 'Bill of Supply',
    tone: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  seller_retail_invoice: {
    label: 'Retail Invoice',
    tone: 'bg-slate-100 text-slate-700 border-slate-300',
  },
  order_summary: {
    label: 'Order Summary',
    tone: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  payment_receipt: {
    label: 'Payment Receipt',
    tone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  credit_note: {
    label: 'GST Credit Note',
    tone: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  refund_receipt: {
    label: 'Refund Receipt',
    tone: 'bg-orange-50 text-orange-800 border-orange-200',
  },
  platform_commission_invoice: {
    label: 'Commission Invoice',
    tone: 'bg-teal-50 text-teal-700 border-teal-200',
  },
};

export const DocumentViewerModal: React.FC<DocumentViewerModalProps> = ({
  documentId,
  onClose,
}) => {
  const [doc, setDoc] = useState<DocumentRecord | null>(null);
  const [events, setEvents] = useState<DocumentEventItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [emailing, setEmailing] = useState(false);

  useEffect(() => {
    if (!documentId) {
      setDoc(null);
      setEvents([]);
      return;
    }

    let active = true;
    setLoading(true);
    documentApi
      .getDocumentById(documentId)
      .then((res) => {
        if (!active) return;
        setDoc(res.document);
        setEvents(res.events || []);
      })
      .catch((err: unknown) => {
        if (!active) return;
        toast.error(err instanceof Error ? err.message : 'Unable to load document.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [documentId]);

  if (!documentId) return null;

  const handleDownloadPdf = async () => {
    if (!doc) return;
    setDownloading(true);
    try {
      await documentApi.downloadDocumentPdf(doc.id, doc.documentNumber);
      toast.success(`Downloaded ${doc.documentNumber}.pdf`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to download PDF.');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrintHtml = async () => {
    if (!doc) return;
    try {
      const html = await documentApi.openDocumentHtmlPreview(doc.id);
      const win = window.open('', '_blank', 'noopener,noreferrer');
      if (win) {
        win.document.write(html);
        win.document.close();
        win.focus();
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to open print view.');
    }
  };

  const handleResendEmail = async () => {
    if (!doc) return;
    setEmailing(true);
    try {
      const res = await documentApi.resendDocumentEmail(doc.id);
      toast.success(`Document sent to ${res.recipientEmail}`);
      const refreshed = await documentApi.getDocumentById(doc.id);
      setEvents(refreshed.events || []);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to email document.');
    } finally {
      setEmailing(false);
    }
  };

  const snap = doc?.snapshotData;
  const meta = doc
    ? DOCUMENT_TYPE_META[doc.documentType] || {
        label: doc.documentType,
        tone: 'bg-slate-100 text-slate-700 border-slate-200',
      }
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50/70">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <FileText size={18} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-slate-900 truncate">
                  {doc ? doc.documentNumber : 'Loading Document...'}
                </h2>
                {meta && (
                  <span className={`px-2 py-0.5 text-[11px] font-semibold rounded-full border ${meta.tone}`}>
                    {meta.label}
                  </span>
                )}
              </div>
              {doc && (
                <p className="text-xs text-slate-500 truncate">
                  Issued by {doc.issuerName} {doc.issuerGstin ? `(GSTIN: ${doc.issuerGstin})` : ''} • FY{' '}
                  {/^[0-9]{4}$/.test(doc.financialYear)
                    ? `20${doc.financialYear.slice(0, 2)}-${doc.financialYear.slice(2, 4)}`
                    : doc.financialYear}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {doc && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handlePrintHtml}
                  icon={<Printer size={14} />}
                >
                  Print
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  loading={emailing}
                  onClick={handleResendEmail}
                  icon={<Mail size={14} />}
                >
                  Email PDF
                </Button>
                <Button
                  size="sm"
                  loading={downloading}
                  onClick={handleDownloadPdf}
                  icon={<FileDown size={14} />}
                >
                  Download PDF
                </Button>
              </>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
              aria-label="Close document preview"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading || !doc || !snap ? (
            <div className="py-16 text-center text-sm text-slate-500">
              Loading statutory document details...
            </div>
          ) : (
            <>
              {doc.documentType === 'credit_note' && snap.originalDocumentNumber && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-2">
                  <span>
                    <strong>Credit Note Against Invoice:</strong> {snap.originalDocumentNumber} (
                    {snap.originalDocumentDate?.slice(0, 10)})
                  </span>
                  {snap.refundReason && <span className="font-medium">Reason: {snap.refundReason}</span>}
                </div>
              )}

              {/* Parties */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1 text-xs">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {doc.issuerType === 'shop' ? 'Supplier / Seller' : 'Issued By'}
                  </p>
                  <p className="text-sm font-bold text-slate-900">
                    {snap.issuer.legalName || snap.issuer.name}
                  </p>
                  {snap.issuer.gstin && (
                    <p className="font-semibold text-indigo-700">GSTIN: {snap.issuer.gstin}</p>
                  )}
                  {snap.issuer.pan && <p className="text-slate-600">PAN: {snap.issuer.pan}</p>}
                  {snap.issuer.state && (
                    <p className="text-slate-600">
                      State: {snap.issuer.state} ({snap.issuer.stateCode || '-'})
                    </p>
                  )}
                  {(snap.issuer.addressLines || []).map((l, idx) => (
                    <p key={idx} className="text-slate-600">
                      {l}
                    </p>
                  ))}
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1 text-xs">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Billed To / Recipient
                  </p>
                  <p className="text-sm font-bold text-slate-900">
                    {snap.recipient.legalName || snap.recipient.name}
                  </p>
                  {snap.recipient.gstin && (
                    <p className="font-semibold text-indigo-700">Buyer GSTIN: {snap.recipient.gstin}</p>
                  )}
                  {(snap.recipient.addressLines || []).map((l, idx) => (
                    <p key={idx} className="text-slate-600">
                      {l}
                    </p>
                  ))}
                  {snap.recipient.phone && <p className="text-slate-600">Phone: {snap.recipient.phone}</p>}
                  {doc.placeOfSupplyState && (
                    <p className="pt-1 font-medium text-slate-700">
                      Place of Supply: {doc.placeOfSupplyState} ({doc.placeOfSupplyCode || '-'}) •{' '}
                      {doc.isInterState ? 'Inter-State (IGST)' : 'Intra-State (CGST+SGST)'}
                    </p>
                  )}
                </div>
              </div>

              {/* Line Items */}
              {snap.items && snap.items.length > 0 && (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                        <tr>
                          <th className="py-2.5 px-3">Item</th>
                          <th className="py-2.5 px-3">HSN</th>
                          <th className="py-2.5 px-3 text-right">Qty</th>
                          <th className="py-2.5 px-3 text-right">Taxable</th>
                          <th className="py-2.5 px-3 text-right">GST %</th>
                          {doc.isInterState ? (
                            <th className="py-2.5 px-3 text-right">IGST</th>
                          ) : (
                            <>
                              <th className="py-2.5 px-3 text-right">CGST</th>
                              <th className="py-2.5 px-3 text-right">
                                {doc.isUtgst ? 'UTGST' : 'SGST'}
                              </th>
                            </>
                          )}
                          <th className="py-2.5 px-3 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {snap.items.map((item) => (
                          <tr key={item.lineNumber}>
                            <td className="py-2.5 px-3">
                              <div className="font-medium text-slate-900">{item.description}</div>
                              {item.sku && <div className="text-[11px] text-slate-500">SKU: {item.sku}</div>}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-slate-600">{item.hsnCode || '—'}</td>
                            <td className="py-2.5 px-3 text-right">{item.quantity}</td>
                            <td className="py-2.5 px-3 text-right">₹{item.taxableAmount.toFixed(2)}</td>
                            <td className="py-2.5 px-3 text-right">{item.gstRate}%</td>
                            {doc.isInterState ? (
                              <td className="py-2.5 px-3 text-right">₹{item.igstAmount.toFixed(2)}</td>
                            ) : (
                              <>
                                <td className="py-2.5 px-3 text-right">₹{item.cgstAmount.toFixed(2)}</td>
                                <td className="py-2.5 px-3 text-right">₹{item.sgstAmount.toFixed(2)}</td>
                              </>
                            )}
                            <td className="py-2.5 px-3 text-right font-semibold text-slate-900">
                              ₹{item.lineTotal.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Totals */}
              <div className="flex flex-col md:flex-row justify-between gap-4 items-start md:items-end bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                <div className="space-y-1 text-xs text-slate-600">
                  <p className="font-semibold text-slate-900">
                    Amount in Words: {snap.totals.amountInWords}
                  </p>
                  {snap.tcsSummary && snap.tcsSummary.tcsTotal > 0 && (
                    <p>
                      Section 52 ECO TCS ({snap.tcsSummary.tcsRatePercent}%): ₹
                      {snap.tcsSummary.tcsTotal.toFixed(2)}
                    </p>
                  )}
                  <p className="flex items-center gap-1.5 text-[11px] text-slate-500 pt-1">
                    <ShieldCheck size={13} className="text-emerald-600" />
                    SHA-256 Integrity: <span className="font-mono">{doc.contentHash.slice(0, 24)}...</span>
                  </p>
                </div>

                <div className="w-full md:w-72 space-y-1.5 text-xs">
                  {snap.totals.discountAmount > 0 && snap.totals.subtotalAmount > 0 && (
                    <>
                      <div className="flex justify-between text-slate-600">
                        <span>Item Subtotal</span>
                        <span>₹{snap.totals.subtotalAmount.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-emerald-700 font-medium">
                        <span>Discount</span>
                        <span>-₹{snap.totals.discountAmount.toFixed(2)}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between text-slate-600">
                    <span>Taxable Value</span>
                    <span>₹{snap.totals.taxableAmount.toFixed(2)}</span>
                  </div>
                  {snap.totals.shippingAmount > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>
                        {[
                          'seller_tax_invoice',
                          'seller_bill_of_supply',
                          'seller_retail_invoice',
                        ].includes(doc.documentType)
                          ? 'Shipping (Included in Items)'
                          : doc.documentType === 'refund_receipt'
                            ? 'Shipping Refund (Included)'
                            : 'Shipping / Delivery'}
                      </span>
                      <span>₹{snap.totals.shippingAmount.toFixed(2)}</span>
                    </div>
                  )}
                  {doc.isGstApplicable &&
                    (doc.isInterState ? (
                      <div className="flex justify-between text-slate-600">
                        <span>IGST</span>
                        <span>₹{snap.totals.igstAmount.toFixed(2)}</span>
                      </div>
                    ) : (
                      <>
                        <div className="flex justify-between text-slate-600">
                          <span>CGST</span>
                          <span>₹{snap.totals.cgstAmount.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>{doc.isUtgst ? 'UTGST' : 'SGST'}</span>
                          <span>₹{snap.totals.sgstAmount.toFixed(2)}</span>
                        </div>
                      </>
                    ))}
                  <div className="flex justify-between font-bold text-sm text-slate-900 pt-1.5 border-t border-slate-300">
                    <span>Total Amount</span>
                    <span>₹{snap.totals.grandTotalAmount.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Audit Trail */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <Clock size={13} />
                  Document Audit History ({events.length})
                </h3>
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {events.map((ev) => (
                    <div
                      key={ev.id}
                      className="px-3.5 py-2.5 flex items-center justify-between text-xs gap-3"
                    >
                      <div>
                        <span className="font-semibold text-slate-800 capitalize">
                          {ev.eventType.replace(/_/g, ' ')}
                        </span>{' '}
                        <span className="text-slate-500">
                          by {ev.actorRole} via {ev.channel}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {new Date(ev.createdAt).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

import api, { getApiErrorMessage } from '@/lib/api-client';
import type {
  DocumentEventItem,
  DocumentRecord,
  DocumentType,
  GstSummaryResponse,
} from '../types/document.types';

export interface ListDocumentsParams {
  page?: number;
  limit?: number;
  documentType?: DocumentType | 'all';
  financialYear?: string;
  status?: string;
  orderId?: string;
  shopId?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export const documentApi = {
  async listDocuments(params?: ListDocumentsParams): Promise<{
    documents: DocumentRecord[];
    pagination: { total: number; page: number; limit: number; totalPages: number };
  }> {
    try {
      const response = await api.get<{
        success: boolean;
        data: DocumentRecord[];
        pagination: { total: number; page: number; limit: number; totalPages: number };
      }>('/api/documents', { params });
      return {
        documents: response.data.data || [],
        pagination: response.data.pagination || { total: 0, page: 1, limit: 15, totalPages: 1 },
      };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch documents.'));
    }
  },

  async getOrderDocuments(orderId: string): Promise<DocumentRecord[]> {
    try {
      const response = await api.get<{ success: boolean; data: DocumentRecord[] }>(
        `/api/documents/order/${encodeURIComponent(orderId)}`,
      );
      return response.data.data || [];
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch order documents.'));
    }
  },

  async getDocumentById(documentId: string): Promise<{
    document: DocumentRecord;
    events: DocumentEventItem[];
    downloadToken: string;
  }> {
    try {
      const response = await api.get<{
        success: boolean;
        data: {
          document: DocumentRecord;
          events: DocumentEventItem[];
          downloadToken: string;
        };
      }>(`/api/documents/${encodeURIComponent(documentId)}`);
      return response.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load document details.'));
    }
  },

  async downloadDocumentPdf(documentId: string, documentNumber?: string): Promise<void> {
    try {
      const response = await api.get<Blob>(
        `/api/documents/${encodeURIComponent(documentId)}/download`,
        { params: { format: 'pdf' }, responseType: 'blob' },
      );
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const safeName = (documentNumber || documentId).replace(/[/\\]/g, '-');
      link.download = `${safeName}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to download document PDF.'));
    }
  },

  async openDocumentHtmlPreview(documentId: string): Promise<string> {
    try {
      const response = await api.get<string>(
        `/api/documents/${encodeURIComponent(documentId)}/download`,
        { params: { format: 'html' }, responseType: 'text' },
      );
      return response.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load document preview.'));
    }
  },

  async issueSellerInvoice(orderId: string, sellerOrderId: string): Promise<{
    id: string;
    documentNumber: string;
    isIdempotentReplay: boolean;
  }> {
    try {
      const response = await api.post<{
        success: boolean;
        data: { id: string; documentNumber: string; isIdempotentReplay: boolean };
      }>(`/api/documents/orders/${encodeURIComponent(orderId)}/issue-seller-invoice`, {
        sellerOrderId,
      });
      return response.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to issue seller invoice.'));
    }
  },

  async resendDocumentEmail(documentId: string, recipientEmail?: string): Promise<{
    documentId: string;
    documentNumber: string;
    recipientEmail: string;
    emailStatus: string;
  }> {
    try {
      const response = await api.post<{
        success: boolean;
        data: {
          documentId: string;
          documentNumber: string;
          recipientEmail: string;
          emailStatus: string;
        };
      }>(`/api/documents/${encodeURIComponent(documentId)}/email`, {
        ...(recipientEmail ? { recipientEmail } : {}),
      });
      return response.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to send document email.'));
    }
  },

  async getGstSummary(params?: {
    shopId?: string;
    financialYear?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<GstSummaryResponse> {
    try {
      const response = await api.get<{ success: boolean; data: GstSummaryResponse }>(
        '/api/documents/gst-summary',
        { params },
      );
      return response.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch GST summary.'));
    }
  },

  async downloadGstSummaryCsv(params?: {
    shopId?: string;
    financialYear?: string;
  }): Promise<void> {
    try {
      const response = await api.get<Blob>('/api/documents/gst-summary', {
        params: { ...params, format: 'csv' },
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const fyLabel = params?.financialYear && /^[0-9]{4}$/.test(params.financialYear)
        ? `20${params.financialYear.slice(0, 2)}-${params.financialYear.slice(2, 4)}`
        : params?.financialYear || 'all';
      link.download = `deedamart-gst-summary-${fyLabel}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to export GST CSV.'));
    }
  },
};

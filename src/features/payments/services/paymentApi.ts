import api, { getApiErrorMessage } from '@/lib/api-client';
import type {
  InitiatePaymentRequest,
  InitiatePaymentResponse,
  AbortPaymentRequest,
  AbortPaymentResponse,
  TimeoutPaymentRequest,
  TimeoutPaymentResponse,
} from '../types/payment.types';

export const paymentApi = {
  /**
   * Initiates payment for an internal order.
   * Calls backend POST /api/payments/initiate to create/retrieve gateway order ID and session attempt.
   */
  async initiatePayment(payload: InitiatePaymentRequest): Promise<InitiatePaymentResponse['data']> {
    try {
      const response = await api.post<InitiatePaymentResponse>(
        '/api/payments/initiate',
        payload,
      );
      return response.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to initiate payment.'));
    }
  },

  /**
   * Marks an unsubmitted Razorpay checkout session as payment_failed when closed via modal.ondismiss.
   * Calls backend POST /api/payments/abort.
   */
  async abortPayment(payload: AbortPaymentRequest): Promise<AbortPaymentResponse['data']> {
    try {
      const response = await api.post<AbortPaymentResponse>(
        '/api/payments/abort',
        payload,
      );
      return response.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to update dismissed payment status.'));
    }
  },

  /**
   * Fails an unconfirmed online payment when webhook confirmation times out / webhook is unreachable.
   * Calls backend POST /api/payments/timeout.
   */
  async timeoutPayment(payload: TimeoutPaymentRequest): Promise<TimeoutPaymentResponse['data']> {
    try {
      const response = await api.post<TimeoutPaymentResponse>(
        '/api/payments/timeout',
        payload,
      );
      return response.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to finalize timed-out payment.'));
    }
  },
};

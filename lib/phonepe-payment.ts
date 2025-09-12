// PhonePe payment utilities for frontend

export interface PhonePePaymentResponse {
  success: boolean;
  data?: {
    merchantOrderId: string;
    paymentId: string;
    amount: number;
    currency: string;
    redirectUrl: string;
    instrumentResponse?: any;
    pricing?: {
      subtotal: number;
      platformFee: number;
      platformFeeRate: number;
      total: number;
    };
  };
  error?: string;
  message?: string;
  details?: string;
}

export interface PhonePePaymentRequest {
  amount: number;
  eventId: string;
  userId?: string;
  ticketTypeId?: string;
  quantity?: number;
  tickets?: Array<{
    ticketTypeId: string;
    quantity: number;
  }>;
  subtotalAmount?: number;
  platformFee?: number;
  platformFeeRate?: number;
}

/**
 * Initialize PhonePe payment by creating an order and redirecting to PhonePe checkout
 */
export async function initializePhonePePayment(
  paymentRequest: PhonePePaymentRequest,
  accessToken?: string
): Promise<PhonePePaymentResponse> {
  try {
    const response = await fetch('/api/payments/phonepe-create-order', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken || ''}`
      },
      body: JSON.stringify(paymentRequest),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Failed to create PhonePe order');
    }

    return result;
  } catch (error) {
    console.error('PhonePe payment initialization failed:', error);
    return {
      success: false,
      error: 'PAYMENT_INIT_FAILED',
      message: 'Failed to initialize payment',
      details: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Redirect to PhonePe checkout page
 */
export function redirectToPhonePeCheckout(redirectUrl: string): void {
  if (typeof window !== 'undefined') {
    window.location.href = redirectUrl;
  }
}

/**
 * Handle PhonePe payment retry
 */
export async function retryPhonePePayment(
  paymentId: string,
  accessToken?: string
): Promise<PhonePePaymentResponse> {
  try {
    const response = await fetch(`/api/payments/phonepe-create-order?retry=true&paymentId=${paymentId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken || ''}`
      },
      // The server will fetch the original payment details from the paymentId
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Failed to retry PhonePe payment');
    }

    return result;
  } catch (error) {
    console.error('PhonePe payment retry failed:', error);
    return {
      success: false,
      error: 'PAYMENT_RETRY_FAILED',
      message: 'Failed to retry payment',
      details: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

import { getPhonePeClient, getPhonePeConfig } from './phonepe-config';
import { StandardCheckoutPayRequest } from 'pg-sdk-node';

export interface PhonePeOrderRequest {
  amount: number;
  merchantOrderId: string;
  userId: string;
  eventId: string;
  userProfile: {
    name: string;
    email: string;
    phone?: string;
  };
}

export interface PhonePeOrderResponse {
  merchantId: string;
  transactionId: string;
  instrumentResponse: {
    redirectInfo: {
      url: string;
    };
  };
}

/**
 * Creates a PhonePe order for payment processing
 */
export const createPhonePeOrder = async (request: PhonePeOrderRequest): Promise<PhonePeOrderResponse> => {
  try {
    const client = getPhonePeClient();
    const phonepeConfig = getPhonePeConfig();
    
    // Create merchant order ID
    const merchantOrderId = `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Calculate amount in paisa (PhonePe expects amount in paisa)
    const amountInPaisa = Math.max(100, Math.round(request.amount * 100)); // Minimum 1 INR
    
    // Create PhonePe payment request using builder pattern
    const paymentRequest = StandardCheckoutPayRequest.builder()
      .merchantOrderId(merchantOrderId)
      .amount(amountInPaisa)
      .redirectUrl(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/callback?merchantOrderId=${merchantOrderId}`)
      .build();

    // Initiate PhonePe payment
    const paymentResponse = await client.pay(paymentRequest);

    return {
      merchantId: process.env.PHONEPE_MERCHANT_ID || '',
      transactionId: merchantOrderId,
      instrumentResponse: {
        redirectInfo: {
          url: paymentResponse.redirectUrl || '',
        },
      },
    };
  } catch (error) {
    console.error('Error creating PhonePe order:', error);
    throw new Error('Failed to create PhonePe order');
  }
};

/**
 * Verifies a PhonePe payment status
 */
export const verifyPhonePePayment = async (merchantOrderId: string): Promise<any> => {
  try {
    const client = getPhonePeClient();
    
    const response = await client.getOrderStatus(merchantOrderId);

    return response;
  } catch (error) {
    console.error('Error verifying PhonePe payment:', error);
    throw new Error('Failed to verify PhonePe payment');
  }
};

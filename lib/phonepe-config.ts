import { StandardCheckoutClient, Env } from '@/lib/phonepe-sdk';
import type { PaymentFlow } from '@/lib/phonepe-sdk';

// PhonePe configuration
const PHONEPE_CONFIG = {
  MERCHANT_ID: process.env.PHONEPE_MERCHANT_ID,
  CLIENT_ID: process.env.PHONEPE_CLIENT_ID,
  CLIENT_SECRET: process.env.PHONEPE_CLIENT_SECRET,
  CLIENT_VERSION: parseInt(process.env.PHONEPE_CLIENT_VERSION || '1'),
  ENVIRONMENT: process.env.NODE_ENV === 'production' ? Env.PRODUCTION : Env.SANDBOX,
  REDIRECT_URL: process.env.PHONEPE_REDIRECT_URL || (process.env.NODE_ENV === 'production' 
    ? `${process.env.NEXT_PUBLIC_APP_URL || 'https://stag-it.in'}/api/payments/phonepe/callback`
    : `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/payments/phonepe/callback`),
  CALLBACK_URL: process.env.PHONEPE_CALLBACK_URL || (process.env.NODE_ENV === 'production' 
    ? `${process.env.NEXT_PUBLIC_APP_URL || 'https://stag-it.in'}/api/webhooks/phonepe`
    : `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/webhooks/phonepe`),
};

// PhonePe client instance
let phonepeClient: StandardCheckoutClient | null = null;

export function getPhonePeClient(): StandardCheckoutClient {
  if (!phonepeClient) {
    if (!PHONEPE_CONFIG.MERCHANT_ID || !PHONEPE_CONFIG.CLIENT_ID || !PHONEPE_CONFIG.CLIENT_SECRET) {
      throw new Error('Missing PhonePe credentials');
    }

    try {
      // Use getInstance method as shown in PhonePe documentation
      phonepeClient = StandardCheckoutClient.getInstance(
        PHONEPE_CONFIG.CLIENT_ID!,
        PHONEPE_CONFIG.CLIENT_SECRET!,
        PHONEPE_CONFIG.CLIENT_VERSION!,
        PHONEPE_CONFIG.ENVIRONMENT
      );
    } catch (error) {
      throw error;
    }
  }
  
  if (!phonepeClient) {
    throw new Error('PhonePe client could not be initialized');
  }
  
  return phonepeClient;
}

export function getPhonePeConfig() {
  return PHONEPE_CONFIG;
}

export function validatePhonePeConfig(): boolean {
  return !!(
    PHONEPE_CONFIG.MERCHANT_ID &&
    PHONEPE_CONFIG.CLIENT_ID &&
    PHONEPE_CONFIG.CLIENT_SECRET
  );
}

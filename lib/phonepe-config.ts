import { StandardCheckoutClient, Env } from 'pg-sdk-node';
import type { PaymentFlow } from 'pg-sdk-node';

// PhonePe configuration
const PHONEPE_CONFIG = {
  MERCHANT_ID: process.env.PHONEPE_MERCHANT_ID,
  CLIENT_ID: process.env.PHONEPE_CLIENT_ID,
  CLIENT_SECRET: process.env.PHONEPE_CLIENT_SECRET,
  CLIENT_VERSION: parseInt(process.env.PHONEPE_CLIENT_VERSION || '1'),
  ENVIRONMENT: process.env.NODE_ENV === 'production' ? Env.PRODUCTION : Env.SANDBOX,
  REDIRECT_URL: process.env.PHONEPE_REDIRECT_URL || `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/payments/phonepe/callback`,
  CALLBACK_URL: process.env.PHONEPE_CALLBACK_URL || `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/webhooks/phonepe`,
};

// PhonePe client instance
let phonepeClient: StandardCheckoutClient | null = null;

export function getPhonePeClient(): StandardCheckoutClient {
  if (!phonepeClient) {
    // Log all environment variables for debugging
    console.log('=== ENVIRONMENT VARIABLES DEBUG ===');
    console.log('All process.env keys:', Object.keys(process.env).filter(key => key.includes('PHONEPE') || key.includes('NEXT_PUBLIC')));
    console.log('PHONEPE_MERCHANT_ID:', process.env.PHONEPE_MERCHANT_ID ? '***' + process.env.PHONEPE_MERCHANT_ID.slice(-4) : 'MISSING');
    console.log('PHONEPE_CLIENT_ID:', process.env.PHONEPE_CLIENT_ID ? '***' + process.env.PHONEPE_CLIENT_ID.slice(-4) : 'MISSING');
    console.log('PHONEPE_CLIENT_SECRET:', process.env.PHONEPE_CLIENT_SECRET ? '***' + process.env.PHONEPE_CLIENT_SECRET.slice(-4) : 'MISSING');
    console.log('PHONEPE_CLIENT_VERSION:', process.env.PHONEPE_CLIENT_VERSION);
    console.log('NODE_ENV:', process.env.NODE_ENV);
    console.log('NEXT_PUBLIC_BASE_URL:', process.env.NEXT_PUBLIC_BASE_URL);
    console.log('PHONEPE_REDIRECT_URL:', process.env.PHONEPE_REDIRECT_URL);
    console.log('PHONEPE_CALLBACK_URL:', process.env.PHONEPE_CALLBACK_URL);
    console.log('=== END ENV DEBUG ===');
    
    console.log('PhonePe Config being used:', {
      MERCHANT_ID: PHONEPE_CONFIG.MERCHANT_ID ? '***' + PHONEPE_CONFIG.MERCHANT_ID.slice(-4) : 'MISSING',
      CLIENT_ID: PHONEPE_CONFIG.CLIENT_ID ? '***' + PHONEPE_CONFIG.CLIENT_ID.slice(-4) : 'MISSING',
      CLIENT_SECRET: PHONEPE_CONFIG.CLIENT_SECRET ? '***' + PHONEPE_CONFIG.CLIENT_SECRET.slice(-4) : 'MISSING',
      CLIENT_VERSION: PHONEPE_CONFIG.CLIENT_VERSION,
      ENVIRONMENT: PHONEPE_CONFIG.ENVIRONMENT === Env.PRODUCTION ? 'PRODUCTION' : 'SANDBOX'
    });
    
    if (!PHONEPE_CONFIG.MERCHANT_ID || !PHONEPE_CONFIG.CLIENT_ID || !PHONEPE_CONFIG.CLIENT_SECRET) {
      console.error('Missing PhonePe credentials:', {
        MERCHANT_ID: !!PHONEPE_CONFIG.MERCHANT_ID,
        CLIENT_ID: !!PHONEPE_CONFIG.CLIENT_ID,
        CLIENT_SECRET: !!PHONEPE_CONFIG.CLIENT_SECRET
      });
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
      console.log('PhonePe client initialized successfully using getInstance()');
    } catch (error) {
      console.error('Failed to initialize PhonePe client:', error);
      console.error('Error details:', {
        message: (error as any).message,
        code: (error as any).code,
        type: (error as any).type,
        httpStatusCode: (error as any).httpStatusCode,
        data: (error as any).data
      });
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

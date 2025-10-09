/**
 * Simple test script to verify PhonePe payment flow
 * Run this script to test if the PhonePe integration is working correctly
 */

import { validatePhonePeConfig } from './lib/phonepe-config';
import { createPhonePeOrder } from './lib/phonepe';

async function testPhonePeFlow() {
  console.log('🧪 Testing PhonePe Payment Flow...\n');

  // Test 1: Validate PhonePe configuration
  console.log('1. Testing PhonePe configuration...');
  try {
    const isValid = validatePhonePeConfig();
    if (isValid) {
      console.log('✅ PhonePe configuration is valid');
    } else {
      console.log('❌ PhonePe configuration is invalid');
      console.log('   Please check your environment variables:');
      console.log('   - PHONEPE_MERCHANT_ID');
      console.log('   - PHONEPE_CLIENT_ID');
      console.log('   - PHONEPE_CLIENT_SECRET');
      return;
    }
  } catch (error) {
    console.log('❌ Error validating PhonePe configuration:', error);
    return;
  }

  // Test 2: Test PhonePe order creation (mock data)
  console.log('\n2. Testing PhonePe order creation...');
  try {
    const mockOrderRequest = {
      amount: 100, // ₹1.00
      merchantOrderId: `TEST_ORDER_${Date.now()}`,
      userId: 'test_user_id',
      eventId: 'test_event_id',
      userProfile: {
        name: 'Test User',
        email: 'test@example.com',
        phone: '9999999999'
      }
    };

    const orderResponse = await createPhonePeOrder(mockOrderRequest);
    console.log('✅ PhonePe order created successfully');
    console.log('   Order details:', {
      merchantId: orderResponse.merchantId,
      transactionId: orderResponse.transactionId,
      redirectUrl: orderResponse.instrumentResponse.redirectInfo.url
    });
  } catch (error) {
    console.log('❌ Error creating PhonePe order:', error);
  }

  // Test 3: Test API endpoint accessibility
  console.log('\n3. Testing API endpoint accessibility...');
  try {
    // This would normally be tested with a real HTTP request
    // For now, we'll just check if the files exist
    const fs = require('fs');
    const path = require('path');
    
    const endpoints = [
      '/app/api/payments/phonepe-create-order/route.ts',
      '/app/api/payments/phonepe/callback/route.ts',
      '/app/api/webhooks/phonepe/route.ts'
    ];

    for (const endpoint of endpoints) {
      const fullPath = path.join(process.cwd(), endpoint);
      if (fs.existsSync(fullPath)) {
        console.log(`✅ ${endpoint} exists`);
      } else {
        console.log(`❌ ${endpoint} not found`);
      }
    }
  } catch (error) {
    console.log('❌ Error checking API endpoints:', error);
  }

  console.log('\n🎉 PhonePe payment flow test completed!');
  console.log('\nNext steps:');
  console.log('1. Make sure all environment variables are set');
  console.log('2. Start the development server: npm run dev');
  console.log('3. Test the payment flow through the web interface');
  console.log('4. Check the PhonePe dashboard for test transactions');
}

// Run the test
testPhonePeFlow().catch(console.error);

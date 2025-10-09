# PhonePe Integration Setup

This document provides the setup instructions for integrating PhonePe payment gateway into the Stag-it application.

## Environment Variables

Add the following environment variables to your `.env.local` file:

### PhonePe Configuration
```bash
# PhonePe Merchant Configuration
PHONEPE_MERCHANT_ID=your_merchant_id_here
PHONEPE_CLIENT_ID=your_client_id_here
PHONEPE_CLIENT_SECRET=your_client_secret_here
PHONEPE_CLIENT_VERSION=1

# PhonePe Webhook Configuration
PHONEPE_WEBHOOK_USERNAME=your_webhook_username_here
PHONEPE_WEBHOOK_PASSWORD=your_webhook_password_here

# PhonePe URLs (optional - will use defaults if not provided)
PHONEPE_REDIRECT_URL=http://localhost:3000/api/payments/phonepe/callback
PHONEPE_CALLBACK_URL=http://localhost:3000/api/webhooks/phonepe
```

## Getting PhonePe Credentials

1. **PhonePe Merchant Account**: 
   - Sign up for a PhonePe merchant account at [PhonePe Business Dashboard](https://merchant.phonepe.com)
   - Complete the KYC process
   - Get your Merchant ID

2. **PhonePe API Credentials**:
   - Contact PhonePe integration team to get your Client ID and Client Secret
   - For UAT (testing) environment, reach out to the PhonePe integration team
   - For production, use the PhonePe business dashboard

3. **Webhook Configuration**:
   - Set up webhook username and password in your PhonePe dashboard
   - Configure the webhook URL to point to: `https://your-domain.com/api/webhooks/phonepe`

## Database Migration

After adding the environment variables, you need to update your database schema to include PhonePe-specific fields:

```bash
# Generate Prisma client
npx prisma generate

# Create and apply migration
npx prisma migrate dev --name add-phonepe-fields
```

## Payment Flow

The PhonePe integration follows this flow:

1. **Order Creation**: Frontend calls `/api/payments/phonepe-create-order`
2. **Payment Initiation**: User is redirected to PhonePe checkout page
3. **Payment Completion**: PhonePe redirects back to `/api/payments/phonepe/callback`
4. **Webhook Notification**: PhonePe sends webhook to `/api/webhooks/phonepe`
5. **Ticket Generation**: System creates tickets upon successful payment

## Testing

### UAT Environment
PhonePe provides a UAT (User Acceptance Testing) environment for testing. Use the UAT credentials and set `NODE_ENV=development` to test the integration.

### Test Scenarios
1. **Successful Payment**: Complete a payment and verify tickets are created
2. **Failed Payment**: Cancel a payment and verify the payment status is updated
3. **Webhook Testing**: Use PhonePe's webhook testing tools to verify webhook handling

## Migration from Razorpay

The system supports both Razorpay and PhonePe during the transition period. To fully migrate:

1. Update all events to use PhonePe as the payment method
2. Remove Razorpay dependencies from package.json
3. Remove Razorpay-specific code from frontend components
4. Update any remaining Razorpay references in documentation

## Troubleshooting

### Common Issues

1. **Signature Verification Failed**: 
   - Check webhook username and password
   - Verify the callback data structure

2. **Payment Not Found**:
   - Ensure the merchant order ID is correctly stored
   - Check the payment status in the database

3. **Redirect Issues**:
   - Verify the redirect URL configuration
   - Check CORS settings for PhonePe domains

### Debug Logging

Enable debug logging by setting:
```bash
DEBUG=phonepe:*
```

## Support

For integration support:
- PhonePe Developer Documentation: https://developer.phonepe.com/payment-gateway
- PhonePe Support: https://www.phonepe.com/contact-us/
- Integration Team: integration@phonepe.com

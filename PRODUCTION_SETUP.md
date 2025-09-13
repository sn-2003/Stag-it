# PhonePe Production Setup

## Required Environment Variables

Add these to your production environment (`.env.production` or hosting platform environment variables):

```bash
# PhonePe Production Credentials
PHONEPE_MERCHANT_ID=YOUR_PRODUCTION_MERCHANT_ID
PHONEPE_CLIENT_ID=YOUR_PRODUCTION_CLIENT_ID
PHONEPE_CLIENT_SECRET=YOUR_PRODUCTION_CLIENT_SECRET
PHONEPE_CLIENT_VERSION=1

# Application Configuration
NODE_ENV=production
NEXT_PUBLIC_BASE_URL=https://your-production-domain.com

# PhonePe URLs (auto-generated from BASE_URL, but can be overridden)
PHONEPE_REDIRECT_URL=https://your-production-domain.com/api/payments/phonepe/callback
PHONEPE_CALLBACK_URL=https://your-production-domain.com/api/webhooks/phonepe
```

## Steps to Get Production Credentials

1. **Complete PhonePe Onboarding**
   - Finish KYC verification for your business
   - Submit required business documents
   - Get your business verified

2. **Request Production Access**
   - Contact PhonePe support or use merchant dashboard
   - Request production environment access
   - Provide your application details and callback URLs

3. **Receive Production Credentials**
   - Production Merchant ID (different from test)
   - Production Client ID
   - Production Client Secret

4. **Update Environment Variables**
   - Replace test credentials with production ones
   - Ensure all URLs use HTTPS (required for production)
   - Set NODE_ENV=production

## Important Notes

- **HTTPS Required**: Production requires HTTPS for all URLs
- **Real Transactions**: Production processes real money transactions
- **Bank Settlement**: Funds will be settled to your registered bank account
- **Testing**: Use UAT environment for testing, production for live transactions
- **Security**: Keep production credentials secure and never commit to version control

## Deployment Checklist

- [ ] Replace test credentials with production credentials
- [ ] Set NODE_ENV=production
- [ ] Configure HTTPS for your domain
- [ ] Verify callback URLs are accessible from internet
- [ ] Test with small amounts first
- [ ] Monitor transactions and settlement reports

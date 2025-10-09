# Resend Email Setup Guide

This guide will help you set up Resend for sending ticket confirmation emails after successful payments.

## Prerequisites

1. A Resend account (sign up at [resend.com](https://resend.com))
2. Resend API key

## Environment Variables

Add the following environment variables to your `.env` file:

```bash
# Resend Configuration
RESEND_API_KEY=your_resend_api_key_here
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Getting Your Resend API Key

1. Log in to your [Resend dashboard](https://resend.com/dashboard)
2. Go to API Keys section
3. Create a new API key or use an existing one
4. Copy the API key and add it to your `.env` file

## Email Configuration

The email service is configured to send emails from:
- **From**: `Stag-it <noreply@stag-it.in>`

### Domain Verification

To send emails from your custom domain (noreply@stag-it.in), you need to:

1. Go to Domains in your Resend dashboard
2. Add your domain `stag-it.in`
3. Follow the DNS verification steps provided by Resend
4. Wait for domain verification (usually takes a few minutes)

### Testing the Setup

You can test the email functionality by:

1. Making a test payment through the application
2. Check if the ticket confirmation email is sent
3. Verify the email content and formatting

## Email Templates

The system includes two email templates:

### 1. Ticket Confirmation Email
- **Trigger**: After successful payment
- **Content**: 
  - Event details (name, date, time, location)
  - Ticket information (number, QR code, quantity, amount)
  - User and attendee information
  - Important instructions

### 2. Payment Failure Email
- **Trigger**: When payment fails
- **Content**:
  - Error details
  - Event information
  - Retry instructions

## Troubleshooting

### Common Issues

1. **Email not sending**
   - Check if `RESEND_API_KEY` is correctly set
   - Verify domain is verified in Resend
   - Check server logs for error messages

2. **Domain not verified**
   - Complete DNS verification in Resend dashboard
   - Wait for propagation (can take up to 48 hours)

3. **Email going to spam**
   - Ensure SPF/DKIM records are properly set
   - Check email content for spam triggers
   - Use verified sending domain

### Debugging

Check the server logs for email-related messages:
- `Ticket confirmation email sent to [email]`
- `Error sending ticket confirmation email: [error]`
- `Payment failure email sent to [email]`

## Testing in Development

During development, you can use Resend's test mode:

1. Set up a test domain in Resend
2. Use test API keys
3. All emails will be captured in the Resend dashboard without actually sending

## Production Deployment

Before deploying to production:

1. **Replace test API key** with production API key
2. **Verify production domain** in Resend
3. **Test email sending** with production configuration
4. **Set up monitoring** for email delivery failures

## Security Notes

- **Never commit API keys** to version control
- **Use environment variables** for sensitive configuration
- **Rotate API keys** periodically
- **Monitor email usage** to prevent abuse

## Support

If you encounter issues:
1. Check Resend's [documentation](https://resend.com/docs)
2. Review server logs for detailed error messages
3. Contact support at nikhil24112003@gmail.com

import { sendTicketConfirmationEmail, sendPaymentFailureEmail } from './lib/resend'

// Test data for ticket confirmation email
const testTicketData = {
  userName: 'Test User',
  userEmail: 'nikhil24112003@gmail.com', // Replace with your test email
  eventName: 'Summer Music Festival 2024',
  eventDate: 'Saturday, July 15, 2024',
  eventTime: '7:00 PM',
  eventLocation: '123 Club Street, Mumbai',
  ticketNumber: 'TKT-1712345678901-ABCD-0',
  qrCodeData: 'EVENT-test-event-id-1712345678901-EFGH',
  quantity: 2,
  amountPaid: 1000,
  clubName: 'Test Club',
  attendeeName: 'John Doe',
  attendeeEmail: 'john@example.com'
}

// Test data for payment failure email
const testFailureData = {
  userEmail: 'nikhil24112003@gmail.com', // Replace with your test email
  userName: 'Test User',
  eventName: 'Summer Music Festival 2024',
  errorReason: 'Payment declined by bank'
}

async function testEmails() {
  console.log('🚀 Starting email flow tests...\n')

  // Test 1: Ticket Confirmation Email
  console.log('📧 Test 1: Sending ticket confirmation email...')
  try {
    const result = await sendTicketConfirmationEmail(testTicketData)
    console.log('✅ Ticket confirmation email sent successfully!')
    console.log('📧 Email details:', result)
  } catch (error) {
    console.error('❌ Failed to send ticket confirmation email:', error)
  }

  console.log('\n' + '='.repeat(50) + '\n')

  // Test 2: Payment Failure Email
  console.log('📧 Test 2: Sending payment failure email...')
  try {
    const result = await sendPaymentFailureEmail(
      testFailureData.userEmail,
      testFailureData.userName,
      testFailureData.eventName,
      testFailureData.errorReason
    )
    console.log('✅ Payment failure email sent successfully!')
    console.log('📧 Email details:', result)
  } catch (error) {
    console.error('❌ Failed to send payment failure email:', error)
  }

  console.log('\n🎉 Email flow tests completed!')
  console.log('💡 Check your email inbox and spam folder for test emails')
  console.log('🔍 Also check your Resend dashboard for delivery status')
}

// Check if environment variables are set
function checkEnvironment() {
  const requiredEnvVars = ['RESEND_API_KEY', 'NEXT_PUBLIC_APP_URL']
  const missingVars = requiredEnvVars.filter(varName => !process.env[varName])
  
  if (missingVars.length > 0) {
    console.error('❌ Missing required environment variables:')
    missingVars.forEach(varName => {
      console.error(`   - ${varName}`)
    })
    console.error('\n💡 Please add these variables to your .env file:')
    console.error('   RESEND_API_KEY=your_resend_api_key_here')
    console.error('   NEXT_PUBLIC_APP_URL=http://localhost:3000')
    process.exit(1)
  }
  
  console.log('✅ Environment variables are properly configured')
}

// Main execution
async function main() {
  console.log('🔧 Checking environment configuration...')
  checkEnvironment()
  console.log('')
  
  await testEmails()
}

// Run the tests
main().catch(console.error)

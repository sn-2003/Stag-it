import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

interface OtpEmailData {
  userName: string
  userEmail: string
  otp: string
}

interface TicketEmailData {
  userName: string
  userEmail: string
  eventName: string
  eventDate: string
  eventTime: string
  eventLocation: string
  ticketNumber: string
  qrCodeData: string
  quantity: number
  amountPaid: number
  clubName: string
  attendeeName?: string | null
  attendeeEmail?: string | null
}

export async function sendTicketConfirmationEmail(data: TicketEmailData) {
  try {
    const { userName, userEmail, eventName, eventDate, eventTime, eventLocation, ticketNumber, qrCodeData, quantity, amountPaid, clubName, attendeeName, attendeeEmail } = data

    const subject = `🎫 Your Ticket for ${eventName} - Confirmation`
    
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Ticket Confirmation</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
              line-height: 1.6;
              color: #333;
              margin: 0;
              padding: 0;
              background-color: #f8fafc;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .header {
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              padding: 30px;
              text-align: center;
              border-radius: 12px 12px 0 0;
            }
            .content {
              background: white;
              padding: 30px;
              border-radius: 0 0 12px 12px;
              box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            }
            .ticket-info {
              background: #f8fafc;
              border: 2px dashed #e2e8f0;
              border-radius: 8px;
              padding: 20px;
              margin: 20px 0;
              text-align: center;
            }
            .qr-code {
              margin: 20px 0;
              text-align: center;
            }
            .qr-code img {
              max-width: 200px;
              height: auto;
              border: 2px solid #e2e8f0;
              border-radius: 8px;
            }
            .event-details {
              background: #f1f5f9;
              border-radius: 8px;
              padding: 20px;
              margin: 20px 0;
            }
            .detail-row {
              display: flex;
              justify-content: space-between;
              margin: 10px 0;
              padding: 5px 0;
              border-bottom: 1px solid #e2e8f0;
            }
            .detail-row:last-child {
              border-bottom: none;
            }
            .detail-label {
              font-weight: 600;
              color: #64748b;
            }
            .detail-value {
              font-weight: 500;
              color: #1e293b;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #e2e8f0;
              color: #64748b;
              font-size: 14px;
            }
            .btn {
              display: inline-block;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              padding: 12px 24px;
              text-decoration: none;
              border-radius: 6px;
              font-weight: 600;
              margin: 10px 0;
            }
            .attendee-info {
              background: #fef3c7;
              border: 1px solid #f59e0b;
              border-radius: 8px;
              padding: 15px;
              margin: 15px 0;
            }
            .attendee-info h4 {
              color: #92400e;
              margin: 0 0 10px 0;
              font-size: 16px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎫 Ticket Confirmed!</h1>
              <p>Your ticket for ${eventName} has been successfully generated</p>
            </div>
            
            <div class="content">
              <p>Hi ${userName},</p>
              <p>Thank you for your purchase! Your ticket for <strong>${eventName}</strong> has been confirmed. Please find your ticket details below.</p>
              
              ${attendeeName && attendeeEmail ? `
                <div class="attendee-info">
                  <h4>🎯 Attendee Information</h4>
                  <p><strong>Name:</strong> ${attendeeName}</p>
                  <p><strong>Email:</strong> ${attendeeEmail}</p>
                  <p><em>Note: This ticket will be used by the attendee mentioned above.</em></p>
                </div>
              ` : ''}
              
              <div class="ticket-info">
                <h3>🎟️ Your Ticket</h3>
                <p><strong>Ticket Number:</strong> ${ticketNumber}</p>
                <p><strong>Quantity:</strong> ${quantity}</p>
                <p><strong>Amount Paid:</strong> ₹${amountPaid}</p>
              </div>
              
              <div class="qr-code">
                <h3>📱 QR Code</h3>
                <p>Show this QR code at the event entrance</p>
                <img src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrCodeData)}" alt="Ticket QR Code" />
                <p><small>Ticket ID: ${ticketNumber}</small></p>
              </div>
              
              <div class="event-details">
                <h3>📅 Event Details</h3>
                <div class="detail-row">
                  <span class="detail-label">Event:</span>
                  <span class="detail-value">${eventName}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Date:</span>
                  <span class="detail-value">${eventDate}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Time:</span>
                  <span class="detail-value">${eventTime}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Location:</span>
                  <span class="detail-value">${eventLocation}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Organizer:</span>
                  <span class="detail-value">${clubName}</span>
                </div>
              </div>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/tickets/${ticketNumber}" class="btn">
                  View Full Ticket Details
                </a>
              </div>
              
              <div class="footer">
                <p><strong>Important:</strong></p>
                <ul style="text-align: left; margin: 10px 0;">
                  <li>Please arrive at least 30 minutes before the event starts</li>
                  <li>Bring a valid ID along with this ticket</li>
                  <li>Save this email or take a screenshot of the QR code</li>
                  <li>This ticket is non-transferable and non-refundable</li>
                </ul>
                <p>If you have any questions, please contact us at nikhil24112003@gmail.com</p>
                <p>&copy; 2024 Stag-it. All rights reserved.</p>
              </div>
            </div>
          </div>
        </body>
      </html>
    `

    const text = `
      🎫 Ticket Confirmation
      
      Hi ${userName},
      
      Thank you for your purchase! Your ticket for "${eventName}" has been confirmed.
      
      ${attendeeName && attendeeEmail ? `
      Attendee Information:
      Name: ${attendeeName}
      Email: ${attendeeEmail}
      
      Note: This ticket will be used by the attendee mentioned above.
      ` : ''}
      
      Ticket Details:
      Ticket Number: ${ticketNumber}
      Quantity: ${quantity}
      Amount Paid: ₹${amountPaid}
      
      Event Details:
      Event: ${eventName}
      Date: ${eventDate}
      Time: ${eventTime}
      Location: ${eventLocation}
      Organizer: ${clubName}
      
      Please show the QR code at the event entrance. You can view your full ticket details here:
      ${process.env.NEXT_PUBLIC_APP_URL}/dashboard/tickets/${ticketNumber}
      
      Important:
      - Please arrive at least 30 minutes before the event starts
      - Bring a valid ID along with this ticket
      - Save this email or take a screenshot of the QR code
      - This ticket is non-transferable and non-refundable
      
      If you have any questions, please contact us at nikhil24112003@gmail.com
      
      © 2024 Stag-it. All rights reserved.
    `

    const result = await resend.emails.send({
      from: 'Stag-it <noreply@stag-it.in>',
      to: [userEmail],
      subject,
      html,
      text,
    })

    console.log('Ticket email sent successfully:', result)
    return result
  } catch (error) {
    console.error('Error in sendTicketConfirmationEmail:', error)
    throw error
  }
}

export async function sendPaymentFailureEmail(userEmail: string, userName: string, eventName: string, errorReason: string) {
  try {
    const subject = `❌ Payment Failed for ${eventName}`
    
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Payment Failed</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
              line-height: 1.6;
              color: #333;
              margin: 0;
              padding: 0;
              background-color: #fef2f2;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .header {
              background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%);
              color: white;
              padding: 30px;
              text-align: center;
              border-radius: 12px 12px 0 0;
            }
            .content {
              background: white;
              padding: 30px;
              border-radius: 0 0 12px 12px;
              box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            }
            .error-box {
              background: #fef2f2;
              border: 1px solid #fecaca;
              border-radius: 8px;
              padding: 20px;
              margin: 20px 0;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #e2e8f0;
              color: #64748b;
              font-size: 14px;
            }
            .btn {
              display: inline-block;
              background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%);
              color: white;
              padding: 12px 24px;
              text-decoration: none;
              border-radius: 6px;
              font-weight: 600;
              margin: 10px 0;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1> Payment Failed</h1>
              <p>We encountered an issue processing your payment</p>
            </div>
            
            <div class="content">
              <p>Hi ${userName},</p>
              <p>We're sorry, but your payment for <strong>${eventName}</strong> could not be processed.</p>
              
              <div class="error-box">
                <h3>🚫 Error Details</h3>
                <p><strong>Reason:</strong> ${errorReason}</p>
                <p><strong>Event:</strong> ${eventName}</p>
              </div>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL}/events" class="btn">
                  Try Again
                </a>
              </div>
              
              <div class="footer">
                <p>If you believe this is an error or need assistance, please contact us at nikhil24112003@gmail.com</p>
                <p>&copy; 2024 Stag-it. All rights reserved.</p>
              </div>
            </div>
          </div>
        </body>
      </html>
    `

    const text = `
      ❌ Payment Failed
      
      Hi ${userName},
      
      We're sorry, but your payment for "${eventName}" could not be processed.
      
      Error Details:
      Reason: ${errorReason}
      Event: ${eventName}
      
      You can try again by visiting: ${process.env.NEXT_PUBLIC_APP_URL}/events
      
      If you believe this is an error or need assistance, please contact us at nikhil24112003@gmail.com
      
      © 2024 Stag-it. All rights reserved.
    `

    const result = await resend.emails.send({
      from: 'Stag-it <noreply@stag-it.in>',
      to: [userEmail],
      subject,
      html,
      text,
    })

    console.log('Failure email sent successfully:', result)
    return result
  } catch (error) {
    console.error('Error in sendPaymentFailureEmail:', error)
    throw error
  }
}

export async function sendOtpEmail(data: OtpEmailData) {
  try {
    const { userName, userEmail, otp } = data

    const subject = `🔐 Your OTP Code for Stag-it Signup`
    
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>OTP Verification</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
              line-height: 1.6;
              color: #333;
              margin: 0;
              padding: 0;
              background-color: #f8fafc;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .header {
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              padding: 30px;
              border-radius: 12px 12px 0 0;
              text-align: center;
            }
            .content {
              background: white;
              padding: 40px 30px;
              border-radius: 0 0 12px 12px;
              box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            }
            .otp-code {
              font-size: 32px;
              font-weight: bold;
              color: #667eea;
              text-align: center;
              letter-spacing: 8px;
              margin: 30px 0;
              padding: 20px;
              background: #f8fafc;
              border-radius: 8px;
              border: 2px dashed #667eea;
            }
            .warning {
              background: #fef3c7;
              border: 1px solid #f59e0b;
              color: #92400e;
              padding: 15px;
              border-radius: 8px;
              margin: 20px 0;
              font-size: 14px;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              color: #6b7280;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🔐 Verify Your Email</h1>
              <p>Complete your Stag-it account setup</p>
            </div>
            
            <div class="content">
              <p>Hi ${userName},</p>
              <p>Thank you for signing up for Stag-it! To complete your registration, please use the following OTP code:</p>
              
              <div class="otp-code">${otp}</div>
              
              <div class="warning">
                <strong>⚠️ Security Notice:</strong><br>
                • This OTP will expire in 10 minutes<br>
                • Never share this code with anyone<br>
                • Stag-it will never ask for your OTP via phone or email
              </div>
              
              <p>If you didn't request this code, please ignore this email or contact our support team.</p>
              
              <div class="footer">
                <p>Best regards,<br>The Stag-it Team</p>
                <p>🎉 Your gateway to amazing events and experiences</p>
              </div>
            </div>
          </div>
        </body>
      </html>
    `

    const text = `
      Hi ${userName},
      
      Thank you for signing up for Stag-it! To complete your registration, please use the following OTP code:
      
      OTP: ${otp}
      
      This OTP will expire in 10 minutes. Never share this code with anyone.
      
      If you didn't request this code, please ignore this email or contact our support team.
      
      Best regards,
      The Stag-it Team
    `

    const result = await resend.emails.send({
      from: 'Stag-it <noreply@stag-it.in>',
      to: userEmail,
      subject,
      html,
      text,
    })

    console.log('OTP email sent successfully:', result)
    return result
  } catch (error) {
    console.error('Error in sendOtpEmail:', error)
    throw error
  }
}

export async function sendWelcomeEmail(userEmail: string, userName?: string) {
  try {
    const subject = `Welcome to Stag-it, ${userName || ''}`

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #4f46e5; padding: 20px; text-align: center; color: white;">
          <h1>Welcome to Stag-it!</h1>
        </div>
        <div style="padding: 20px; background-color: #f9fafb;">
          <p>Hello ${userName || 'there'},</p>
          <p>Thanks for joining Stag-it — were excited to have you. Complete your profile and start exploring your vibe.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://stag-it.vercel.app'}" style="display: inline-block; padding: 12px 24px; background-color: #4f46e5; color: white; text-decoration: none; border-radius: 4px; font-weight: bold;">Get Started</a>
          </div>
          <p>Best regards,<br/>The Stag-it Team</p>
        </div>
      </div>
    `

    const text = `Welcome to Stag-it! Visit ${process.env.NEXT_PUBLIC_APP_URL || 'https://stag-it.vercel.app'}`

    const result = await resend.emails.send({
      from: 'Stag-it <noreply@stag-it.in>',
      to: userEmail,
      subject,
      html,
      text,
    })

    console.log('Welcome email sent to:', userEmail)
    return result
  } catch (error) {
    console.error('Error sending welcome email:', error)
    throw error
  }
}

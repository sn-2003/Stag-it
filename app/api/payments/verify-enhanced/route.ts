import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import crypto from "crypto"

// Maximum number of retry attempts for failed payments
const MAX_RETRY_ATTEMPTS = 3

// Time to wait before allowing another retry (in milliseconds)
const RETRY_DELAY = 15 * 60 * 1000 // 15 minutes

export async function POST(request: NextRequest) {
  try {
    const { 
      razorpay_payment_id, 
      razorpay_order_id, 
      razorpay_signature, 
      orderId, 
      registrationData
    } = await request.json()

    // Verify required parameters
    if (!razorpay_payment_id || !razorpay_order_id || !razorpay_signature) {
      return NextResponse.json(
        { 
          success: false,
          error: "MISSING_PARAMETERS",
          message: "Missing required payment parameters" 
        },
        { status: 400 }
      )
    }

    // Verify user authentication
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { 
          success: false,
          error: "UNAUTHORIZED",
          message: "Please log in to complete payment" 
        },
        { status: 401 }
      )
    }

    // Find the payment record
    const payment = await prisma.payment.findFirst({
      where: {
        razorpayOrderId: razorpay_order_id,
        paymentStatus: 'PENDING',
        userId: session.user.id
      },
      include: {
        paymentItems: true,
        event: {
          include: {
            ticketTypes: true
          }
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    })

    if (!payment) {
      return NextResponse.json(
        { 
          success: false,
          error: "PAYMENT_NOT_FOUND",
          message: "Payment not found or already processed" 
        },
        { status: 404 }
      )
    }

    // Verify Razorpay signature
    const razorpayWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET
    if (!razorpayWebhookSecret) {
      return NextResponse.json(
        { 
          success: false,
          error: "CONFIGURATION_ERROR",
          message: "Webhook secret not configured" 
        },
        { status: 500 }
      )
    }

    const expectedSignature = crypto
      .createHmac('sha256', razorpayWebhookSecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex')

    if (expectedSignature !== razorpay_signature) {
      return NextResponse.json(
        { 
          success: false,
          error: "INVALID_SIGNATURE",
          message: "Invalid payment signature" 
        },
        { status: 400 }
      )
    }

    // Process payment and create tickets in a transaction
    await prisma.$transaction(async (tx) => {
      // Update payment status
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          paymentStatus: 'COMPLETED',
          razorpayPaymentId: razorpay_payment_id,
          razorpaySignature: razorpay_signature,
          completedAt: new Date(),
          updatedAt: new Date()
        }
      })

      // Calculate total amount paid (including platform fee)
      const totalAmountPaid = Number(payment.amount);
      const platformFee = Number(payment.transactionFee || 0);
      const subtotalAmount = Number(payment.netAmount || totalAmountPaid - platformFee);
      let totalTicketsCreated = 0;

      // Create tickets for each payment item
      for (const item of payment.paymentItems) {
        // Calculate the amount per ticket for this ticket type
        const itemSubtotal = Number(item.totalPrice);
        const itemPlatformFee = Math.round((itemSubtotal / subtotalAmount) * platformFee);
        const itemTotalAmount = itemSubtotal + itemPlatformFee;
        const amountPerTicket = itemTotalAmount / item.quantity;

        // Generate unique ticket data for each ticket in the quantity
        for (let i = 0; i < item.quantity; i++) {
          const ticketNumber = `TKT-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}-${i}`;
          const qrCodeData = `EVENT-${payment.eventId}-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

          // Get attendee information from registration data
          let attendeeName = payment.user.name || null;
          let attendeeEmail = payment.user.email || null;

          if (registrationData?.attendeeInfo) {
            attendeeName = registrationData.attendeeInfo.fullName || attendeeName;
            attendeeEmail = registrationData.attendeeInfo.email || attendeeEmail;
          }

          await tx.ticket.create({
            data: {
              userId: payment.userId,
              eventId: payment.eventId,
              ticketTypeId: item.ticketTypeId,
              paymentId: payment.id,
              ticketNumber: ticketNumber,
              qrCodeData: qrCodeData,
              amountPaid: amountPerTicket, // Amount per ticket including platform fee
              paymentMethod: payment.paymentMethod,
              ticketStatus: 'ACTIVE',
              quantity: 1,
              attendeeName: attendeeName,
              attendeeEmail: attendeeEmail
            }
          });
        }

        // Update ticket type sold count
        await tx.ticketType.update({
          where: { id: item.ticketTypeId },
          data: { 
            soldCount: { 
              increment: item.quantity 
            },
            updatedAt: new Date()
          }
        });

        totalTicketsCreated += item.quantity;
      }

      // Log the successful payment verification
      console.log('Payment verification successful:', {
        paymentId: payment.id,
        userId: payment.userId,
        eventId: payment.eventId,
        totalAmountPaid: totalAmountPaid,
        platformFee: platformFee,
        subtotalAmount: subtotalAmount,
        ticketsCreated: totalTicketsCreated
      });

      // Return the success response
      return NextResponse.json({
        success: true,
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id,
        status: 'COMPLETED',
        ticketCount: totalTicketsCreated,
        timestamp: new Date().toISOString()
      });
    })

  } catch (error) {
    console.error("Payment verification error:", error)
    return NextResponse.json(
      { 
        success: false,
        error: "VERIFICATION_FAILED",
        message: error instanceof Error ? error.message : "Payment verification failed"
      },
      { status: 500 }
    )
  }
}
import { NextResponse } from "next/server"
import { headers } from "next/headers"
import { prisma } from "@/lib/prisma"
import crypto from "crypto"

// CORS headers for preflight requests
export const OPTIONS = async () => {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, x-razorpay-signature',
    },
  })
}

type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED'

interface PaymentEntity {
  id: string
  order_id: string
  amount: number
  currency: string
  status?: string
  error?: {
    code: string
    description: string
  }
}

interface RefundEntity {
  payment_id: string
  amount: number
  status: string
}

interface WebhookPayload {
  event: string
  payload: {
    payment?: {
      entity: PaymentEntity
    }
    payment_link?: {
      entity: {
        payment: PaymentEntity
      }
    }
    refund?: {
      entity: RefundEntity
    }
  }
}

// Handle failed payment event
async function handleFailedPayment(payment: PaymentEntity) {
  try {
    const { id: razorpayPaymentId, order_id: razorpayOrderId, error } = payment
    
    // Update payment status in database
    await prisma.payment.updateMany({
      where: {
        razorpayPaymentId,
        razorpayOrderId,
        paymentStatus: 'PENDING'
      },
      data: {
        paymentStatus: 'FAILED',
        errorCode: error?.code || 'UNKNOWN_ERROR',
        errorDescription: error?.description || 'Payment failed',
        failedAt: new Date(),
        updatedAt: new Date()
      }
    })

    // Get payment details for notification
    const paymentDetails = await prisma.payment.findFirst({
      where: {
        razorpayPaymentId,
        razorpayOrderId,
      },
      include: {
        user: {
          select: {
            email: true,
            name: true,
          },
        },
        event: {
          select: {
            title: true,
            club: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    })

    if (paymentDetails) {
      // Log the payment failure (email sending can be implemented separately)
      console.log('Payment failed:', {
        to: paymentDetails.user?.email || 'unknown@example.com',
        userName: paymentDetails.user?.name || 'User',
        eventName: paymentDetails.event?.title || 'Unknown Event',
        clubName: paymentDetails.event?.club?.name || 'Unknown Club',
        amount: payment.amount / 100, // Convert to base unit
        currency: payment.currency,
        errorMessage: error?.description || 'Payment failed',
        paymentId: razorpayPaymentId,
      })
    }

    return { success: true, message: 'Payment marked as failed' }
  } catch (error) {
    console.error('Error handling failed payment:', error)
    return { success: false, error: 'Failed to process payment failure' }
  }
}

// Define the payment item type
type PaymentItem = {
  id: string;
  paymentId: string;
  ticketTypeId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  createdAt: Date;
  updatedAt: Date;
};

// Define the payment with relations type
type PaymentWithRelations = {
  id: string;
  userId: string;
  eventId: string | null;
  amount: number;
  currency: string;
  paymentMethod: string;
  paymentStatus: string;
  razorpayPaymentId: string | null;
  razorpayOrderId: string | null;
  paymentItems: PaymentItem[];
  user: {
    id: string;
    name: string | null;
    email: string | null;
  };
  event: {
    id: string;
    title: string;
    club: {
      id: string;
      name: string;
    };
  } | null;
};

// Handle successful payment event
async function handleSuccessfulPayment(payment: PaymentEntity) {
  try {
    const { id: razorpayPaymentId, order_id: razorpayOrderId } = payment;
    const now = new Date();

    // Start a transaction to ensure data consistency
    await prisma.$transaction(async (tx) => {
      // Get payment with items before updating
      const paymentRecord = await tx.payment.findFirst({
        where: {
          razorpayPaymentId,
          razorpayOrderId,
          paymentStatus: 'PENDING',
          eventId: { not: null } // Ensure eventId is not null
        },
        include: {
          paymentItems: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          event: {
            include: {
              club: {
                select: {
                  id: true,
                  name: true
                }
              }
            }
          }
        }
      }) as unknown as PaymentWithRelations | null;

      if (!paymentRecord) {
        throw new Error('Payment not found, already processed, or missing event ID');
      }

      // Type guard to ensure required fields are present
      if (!paymentRecord.eventId) {
        throw new Error('Event ID is required for ticket creation');
      }

      // Update payment status
      await tx.payment.update({
        where: { id: paymentRecord.id },
        data: {
          paymentStatus: 'COMPLETED',
          completedAt: now,
          updatedAt: now
        }
      });

      // Create tickets for each payment item
      for (const item of paymentRecord.paymentItems) {
        // Generate unique ticket data for each ticket in the quantity
        for (let i = 0; i < item.quantity; i++) {
          const ticketData = {
            userId: paymentRecord.userId,
            eventId: paymentRecord.eventId as string, // We've already checked this is not null
            ticketTypeId: item.ticketTypeId,
            ticketNumber: `TKT-${Date.now()}-${Math.floor(Math.random() * 10000)}-${i}`,
            qrCodeData: `EVENT-${paymentRecord.eventId}-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
            amountPaid: item.unitPrice,
            paymentMethod: paymentRecord.paymentMethod,
            quantity: 1,
            purchaseDate: now,
            ticketStatus: 'ACTIVE' as const,
            paymentId: paymentRecord.id
          };

          await tx.ticket.create({
            data: ticketData
          });
        }
      }

      // Calculate total tickets created
      let ticketCount = 0;
      for (const item of paymentRecord.paymentItems) {
        ticketCount += item.quantity;
      }
      
      console.log('Payment succeeded and tickets created:', {
        paymentId: paymentRecord.id,
        userId: paymentRecord.userId,
        eventId: paymentRecord.eventId,
        amount: payment.amount / 100, // Convert to base unit
        currency: payment.currency,
        ticketCount: ticketCount.toString()
      })
    })

    return { success: true, message: 'Payment processed and tickets created successfully' }
  } catch (error) {
    console.error('Error handling successful payment:', error)
    return { success: false, error: 'Failed to process payment success' }
  }
}

// Handle refund event
async function handleRefund(refund: RefundEntity) {
  try {
    const { payment_id: razorpayPaymentId } = refund
    const now = new Date()

    // Update payment status in database
    await prisma.payment.updateMany({
      where: {
        razorpayPaymentId,
        paymentStatus: 'COMPLETED'
      },
      data: {
        paymentStatus: 'REFUNDED',
        refundedAt: now,
        updatedAt: now
      }
    })

    // Get payment details for notification
    const paymentDetails = await prisma.payment.findFirst({
      where: {
        razorpayPaymentId,
      },
      include: {
        user: {
          select: {
            email: true,
            name: true,
          },
        },
        event: {
          select: {
            title: true,
            club: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    })

    if (paymentDetails) {
      // Log the refund (email sending can be implemented separately)
      console.log('Refund processed:', {
        to: paymentDetails.user?.email || 'unknown@example.com',
        userName: paymentDetails.user?.name || 'User',
        eventName: paymentDetails.event?.title || 'Unknown Event',
        clubName: paymentDetails.event?.club?.name || 'Unknown Club',
        amount: refund.amount / 100, // Convert to base unit
        currency: paymentDetails.currency,
        paymentId: razorpayPaymentId,
        refundStatus: refund.status,
      })
    }

    return { success: true, message: 'Payment marked as refunded' }
  } catch (error) {
    console.error('Error handling refund:', error)
    return { success: false, error: 'Failed to process refund' }
  }
}

// Verify the webhook signature
function verifyWebhookSignature(
  webhookBody: string,
  signature: string,
  secret: string
): boolean {
  try {
    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(webhookBody)
      .digest("hex")

    // Use timingSafeEqual to prevent timing attacks
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    )
  } catch (error) {
    console.error('Error verifying webhook signature:', error)
    return false
  }
}

export async function POST(request: Request) {
  // Handle CORS preflight
  if (request.method === 'OPTIONS') {
    return new NextResponse(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, x-razorpay-signature',
      },
    })
  }
  try {
    const WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET
    if (!WEBHOOK_SECRET) {
      console.error("RAZORPAY_WEBHOOK_SECRET is not set")
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      )
    }

    // Get the raw body and headers
    const payload = await request.text()
    const headersList = await headers()
    const signature = headersList.get("x-razorpay-signature")

    if (!signature) {
      return NextResponse.json(
        { error: "Missing signature" },
        { status: 400 }
      )
    }

    // Verify the webhook signature
    const isSignatureValid = verifyWebhookSignature(payload, signature, WEBHOOK_SECRET)

    if (!isSignatureValid) {
      return NextResponse.json(
        { error: "Invalid signature" },
        { status: 400 }
      )
    }

    // Parse the webhook payload
    const event: WebhookPayload = JSON.parse(payload)
    const { event: eventType, payload: eventPayload } = event

    console.log(`Received webhook event: ${eventType}`, eventPayload)

    // Handle different webhook events
    try {
      switch (eventType) {
        case 'payment.failed':
          if (eventPayload.payment) {
            await handleFailedPayment(eventPayload.payment.entity)
          }
          break
        
        case 'payment.captured':
          if (eventPayload.payment) {
            await handleSuccessfulPayment(eventPayload.payment.entity)
          }
          break
        
        case 'payment_link.paid':
          if (eventPayload.payment_link) {
            await handleSuccessfulPayment(eventPayload.payment_link.entity.payment)
          }
          break
        
        case 'refund.processed':
          if (eventPayload.refund) {
            await handleRefund(eventPayload.refund.entity)
          }
          break
        
        default:
          console.log(`Unhandled event type: ${eventType}`)
      }
    } catch (error) {
      console.error(`Error processing ${eventType} event:`, error)
      // Don't fail the webhook, just log the error
    }

    return NextResponse.json(
      { success: true },
      {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, x-razorpay-signature',
        },
      }
    )
  } catch (error) {
    console.error('Error processing webhook:', error)
    return NextResponse.json(
      { error: 'Error processing webhook' },
      { status: 500 }
    )
  }
}

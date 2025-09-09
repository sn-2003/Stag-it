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

type PaymentWithRelations = {
  id: string;
  userId: string;
  eventId: string | null;
  amount: number;
  currency: string;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  razorpayPaymentId: string | null;
  razorpayOrderId: string | null;
  razorpaySignature: string | null;
  transactionFee: number;
  netAmount: number | null;
  retryAttempts: number;
  lastRetryAttempt: Date | null;
  failedAt: Date | null;
  errorCode: string | null;
  errorDescription: string | null;
  completedAt: Date | null;
  refundedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  paymentItems: Array<{
    id: string;
    paymentId: string;
    ticketTypeId: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    createdAt: Date;
    updatedAt: Date;
  }>;
  user: {
    id: string;
    name: string | null;
    email: string;
  };
  event: {
    id: string;
    title: string;
    eventDate: Date;
    startTime: string;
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
          eventId: { not: undefined } // Ensure eventId is not null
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

      // Calculate total amount paid (including platform fee)
      const totalAmountPaid = Number(paymentRecord.amount);
      const platformFee = Number(paymentRecord.transactionFee || 0);
      const subtotalAmount = Number(paymentRecord.netAmount || totalAmountPaid - platformFee);

      // Create tickets for each payment item
      for (const item of paymentRecord.paymentItems) {
        // Calculate the amount per ticket for this ticket type
        // This distributes the total amount (including platform fee) proportionally
        const itemSubtotal = Number(item.totalPrice);
        const itemPlatformFee = Math.round((itemSubtotal / subtotalAmount) * platformFee);
        const itemTotalAmount = itemSubtotal + itemPlatformFee;
        const amountPerTicket = itemTotalAmount / item.quantity;

        // Generate unique ticket data for each ticket in the quantity
        for (let i = 0; i < item.quantity; i++) {
          const ticketNumber = `TKT-${Date.now()}-${Math.floor(Math.random() * 10000)}-${i}`;
          const qrCodeData = `EVENT-${paymentRecord.eventId}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

          const ticketData = {
            userId: paymentRecord.userId,
            eventId: paymentRecord.eventId as string,
            ticketTypeId: item.ticketTypeId,
            paymentId: paymentRecord.id,
            ticketNumber: ticketNumber,
            qrCodeData: qrCodeData,
            amountPaid: amountPerTicket, // Amount per ticket including platform fee
            paymentMethod: paymentRecord.paymentMethod,
            quantity: 1,
            purchaseDate: now,
            ticketStatus: 'ACTIVE' as const,
            attendeeName: paymentRecord.user.name || null,
            attendeeEmail: paymentRecord.user.email || null
          };

          await tx.ticket.create({
            data: ticketData
          });
        }

        // Update ticket type sold count
        await tx.ticketType.update({
          where: { id: item.ticketTypeId },
          data: { 
            soldCount: { 
              increment: item.quantity 
            } 
          }
        });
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
        totalAmountPaid: totalAmountPaid,
        platformFee: platformFee,
        subtotalAmount: subtotalAmount,
        currency: payment.currency,
        ticketCount: ticketCount,
        ticketsCreated: paymentRecord.paymentItems.map(item => ({
          ticketTypeId: item.ticketTypeId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice
        }))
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
    const { payment_id: razorpayPaymentId, amount: refundAmount } = refund;

    // Find the payment record
    const paymentRecord = await prisma.payment.findFirst({
      where: {
        razorpayPaymentId,
        paymentStatus: 'COMPLETED'
      },
      include: {
        tickets: true
      }
    });

    if (!paymentRecord) {
      throw new Error('Payment not found for refund');
    }

    // Update payment status to refunded
    await prisma.payment.update({
      where: { id: paymentRecord.id },
      data: {
        paymentStatus: 'REFUNDED',
        refundedAt: new Date(),
        updatedAt: new Date()
      }
    });

    // Update all tickets to cancelled status
    await prisma.ticket.updateMany({
      where: {
        paymentId: paymentRecord.id
      },
      data: {
        ticketStatus: 'CANCELLED',
        updatedAt: new Date()
      }
    });

    // Decrement sold count for ticket types
    for (const ticket of paymentRecord.tickets) {
      await prisma.ticketType.update({
        where: { id: ticket.ticketTypeId },
        data: {
          soldCount: { decrement: 1 }
        }
      });
    }

    console.log('Refund processed successfully:', {
      paymentId: paymentRecord.id,
      refundAmount: refundAmount / 100,
      ticketsCancelled: paymentRecord.tickets.length
    });

    return { success: true, message: 'Refund processed successfully' }
  } catch (error) {
    console.error('Error handling refund:', error)
    return { success: false, error: 'Failed to process refund' }
  }
}

// Verify Razorpay signature
function verifySignature(payload: string, signature: string, secret: string): boolean {
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');

  return crypto.timingSafeEqual(
    Buffer.from(signature, 'hex'),
    Buffer.from(expectedSignature, 'hex')
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.text();
    const headersList = await headers();
    const signature = headersList.get('x-razorpay-signature') || '';

    if (!signature) {
      console.error('Missing Razorpay signature');
      return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
    }

    // Verify webhook signature
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      console.error('RAZORPAY_WEBHOOK_SECRET not configured');
      return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 500 });
    }

    if (!verifySignature(body, signature, webhookSecret)) {
      console.error('Invalid webhook signature');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    const payload: WebhookPayload = JSON.parse(body);
    console.log('Received webhook event:', payload.event);

    // Handle different webhook events
    switch (payload.event) {
      case 'payment.captured':
        if (payload.payload.payment?.entity) {
          const result = await handleSuccessfulPayment(payload.payload.payment.entity);
          if (result.success) {
            return NextResponse.json({ success: true, message: result.message });
          } else {
            return NextResponse.json({ error: result.error }, { status: 400 });
          }
        }
        break;

      case 'payment_link.paid':
        if (payload.payload.payment_link?.entity?.payment) {
          const result = await handleSuccessfulPayment(payload.payload.payment_link.entity.payment);
          if (result.success) {
            return NextResponse.json({ success: true, message: result.message });
          } else {
            return NextResponse.json({ error: result.error }, { status: 400 });
          }
        }
        break;

      case 'payment.refunded':
        if (payload.payload.refund?.entity) {
          const result = await handleRefund(payload.payload.refund.entity);
          if (result.success) {
            return NextResponse.json({ success: true, message: result.message });
          } else {
            return NextResponse.json({ error: result.error }, { status: 400 });
          }
        }
        break;

      default:
        console.log('Unhandled webhook event:', payload.event);
        return NextResponse.json({ success: true, message: 'Event not handled' });
    }

    return NextResponse.json({ success: true, message: 'Webhook processed' });
  } catch (error) {
    console.error('Webhook processing error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
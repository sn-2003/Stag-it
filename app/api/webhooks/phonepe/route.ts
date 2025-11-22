import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getPhonePeClient, validatePhonePeConfig } from "@/lib/phonepe-config"
import crypto from "crypto"
import type { Prisma } from "@prisma/client"

export async function POST(request: NextRequest) {
  try {
    // Validate PhonePe configuration
    if (!validatePhonePeConfig()) {
      console.error('PhonePe configuration is not properly set up')
      return NextResponse.json({ error: "PhonePe configuration is not properly set up" }, { status: 500 })
    }

    // Get the raw body for signature verification
    const rawBody = await request.text()
    const signature = request.headers.get('x-verify') || request.headers.get('X-VERIFY')
    
    if (!signature) {
      console.error('Missing PhonePe signature in webhook')
      return NextResponse.json({ error: "Missing signature" }, { status: 400 })
    }

    console.log('PhonePe webhook received for validation')

    // Get PhonePe client
    const phonepeClient = getPhonePeClient()

    // Validate the callback signature
    const callbackResponse = phonepeClient.validateCallback(
      process.env.PHONEPE_WEBHOOK_USERNAME || '',
      process.env.PHONEPE_WEBHOOK_PASSWORD || '',
      signature,
      rawBody
    )

    // Check if the validation was successful (the response structure may vary)
    if (!callbackResponse) {
      console.error('Invalid PhonePe webhook signature')
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 })
    }

    console.log('PhonePe webhook validated successfully:', callbackResponse)

    // Parse the callback data
    const callbackData = JSON.parse(rawBody)
    const { response } = callbackData

    if (!response || !response.merchantOrderId) {
      console.error('Invalid callback data structure:', callbackData)
      return NextResponse.json({ error: "Invalid callback data" }, { status: 400 })
    }

    const merchantOrderId = response.merchantOrderId
    const transactionId = response.transactionId
    const paymentState = response.state || response.code
    // Generate event ID from merchantOrderId and transactionId for deduplication
    const eventId = response.eventId || (transactionId ? `${merchantOrderId}-${transactionId}` : merchantOrderId)

    console.log('Processing PhonePe webhook for order:', { merchantOrderId, transactionId, paymentState, eventId })

    // Check for duplicate webhook event (deduplication)
    const existingWebhookEvent = await prisma.webhookEvent.findFirst({
      where: {
        OR: [
          { eventId: eventId }, // PhonePe event ID if available
          {
            merchantOrderId: merchantOrderId,
            transactionId: transactionId || undefined,
            status: 'PROCESSED'
          }
        ]
      }
    })

    if (existingWebhookEvent && existingWebhookEvent.status === 'PROCESSED') {
      console.log(`Webhook already processed for order: ${merchantOrderId}, eventId: ${eventId}`)
      return NextResponse.json({
        success: true,
        message: "Webhook already processed",
        idempotent: true,
        orderId: merchantOrderId,
        paymentId: existingWebhookEvent.paymentId
      })
    }

    // Create webhook event record for tracking
    let webhookEvent = existingWebhookEvent
    if (!webhookEvent) {
      webhookEvent = await prisma.webhookEvent.create({
        data: {
          merchantOrderId,
          transactionId: transactionId || undefined,
          eventId: eventId,
          signature,
          payload: callbackData,
          status: 'PENDING'
        }
      })
    } else {
      // Update existing pending webhook event
      webhookEvent = await prisma.webhookEvent.update({
        where: { id: webhookEvent.id },
        data: {
          retryCount: { increment: 1 },
          updatedAt: new Date()
        }
      })
    }

    // Find the corresponding payment record
    const payment = await prisma.payment.findFirst({
      where: {
        phonepeMerchantOrderId: merchantOrderId as any,
        paymentStatus: "PENDING",
      } as any,
      include: {
        event: true,
        paymentItems: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
    })

    if (!payment) {
      console.log(`Payment with PhonePe Merchant Order ID ${merchantOrderId} not found or already processed.`)
      
      // Update webhook event with not found status
      await prisma.webhookEvent.update({
        where: { id: webhookEvent.id },
        data: {
          status: 'FAILED',
          errorMessage: 'Payment not found or already processed'
        }
      })
      
      return NextResponse.json({ success: false, error: "Payment not found" }, { status: 404 })
    }

    // Link webhook event to payment
    await prisma.webhookEvent.update({
      where: { id: webhookEvent.id },
      data: { paymentId: payment.id }
    })

    // Process payment based on status
    if (paymentState === 'COMPLETED' || paymentState === 'SUCCESS') {
      // Payment successful - create tickets
      try {
        await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
          // Update payment status
          await tx.payment.update({
            where: { id: payment.id },
            data: {
              paymentStatus: "COMPLETED",
              phonepeTransactionId: transactionId as any,
              paidAt: new Date(),
            } as any,
          })

          // Calculate total amount paid (including platform fee)
          const totalAmountPaid = Number(payment.amount);
          const platformFee = Number(payment.transactionFee || 0);
          const subtotalAmount = Number(payment.netAmount || totalAmountPaid - platformFee);

          // Create tickets for each payment item with optimistic locking
          for (const item of payment.paymentItems) {
            // Get current version of ticket type for optimistic locking
            const ticketType = await tx.ticketType.findUnique({
              where: { id: item.ticketTypeId },
              select: { version: true }
            })

            if (!ticketType) {
              throw new Error(`Ticket type ${item.ticketTypeId} not found`)
            }

            // Calculate the amount per ticket for this ticket type
            const itemSubtotal = Number(item.totalPrice);
            const itemPlatformFee = Math.round((itemSubtotal / subtotalAmount) * platformFee);
            const itemTotalAmount = itemSubtotal + itemPlatformFee;
            const amountPerTicket = itemTotalAmount / item.quantity;

            // Generate unique ticket data for each ticket in the quantity
            for (let i = 0; i < item.quantity; i++) {
              const ticketNumber = `TKT-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}-${i}`;
              const qrCodeData = `EVENT-${payment.eventId}-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

              const ticketData: Prisma.TicketCreateInput = {
                user: { connect: { id: payment.userId } },
                event: { connect: { id: payment.eventId! } },
                ticketType: { connect: { id: item.ticketTypeId } },
                payment: { connect: { id: payment.id } },
                ticketNumber: ticketNumber,
                qrCodeData: qrCodeData,
                amountPaid: amountPerTicket,
                paymentMethod: payment.paymentMethod,
                ticketStatus: "ACTIVE",
                quantity: 1
              };
              
              await tx.ticket.create({
                data: ticketData
              })
            }

            // Update ticket type sold count with optimistic locking
            const updated = await tx.ticketType.updateMany({
              where: {
                id: item.ticketTypeId,
                version: ticketType.version // Only update if version matches
              },
              data: {
                soldCount: { increment: item.quantity },
                version: { increment: 1 }
              }
            })

            if (updated.count === 0) {
              throw new Error(`Concurrent modification detected for ticket type ${item.ticketTypeId}. Please retry.`)
            }
          }
        })

        // Mark webhook event as processed
        await prisma.webhookEvent.update({
          where: { id: webhookEvent.id },
          data: {
            status: 'PROCESSED',
            processedAt: new Date()
          }
        })

        console.log(`Successfully processed PhonePe webhook and created tickets for Order ID: ${merchantOrderId}`)
        
        return NextResponse.json({ 
          success: true, 
          message: "Payment processed successfully",
          orderId: merchantOrderId,
          paymentId: payment.id
        })
      } catch (error: any) {
        console.error('Error processing webhook payment:', error)
        
        // Mark webhook event as failed
        await prisma.webhookEvent.update({
          where: { id: webhookEvent.id },
          data: {
            status: 'FAILED',
            errorMessage: error.message || 'Unknown error'
          }
        })

        throw error
      }
      
    } else if (paymentState === 'FAILED' || paymentState === 'CANCELLED') {
      // Payment failed
      try {
        await prisma.payment.update({
          where: { id: payment.id },
          data: {
            paymentStatus: "FAILED",
            phonepeTransactionId: transactionId as any,
            errorCode: paymentState,
            errorDescription: response.responseMessage || 'Payment failed or cancelled',
            failedAt: new Date(),
          } as any,
        })

        // Mark webhook event as processed
        await prisma.webhookEvent.update({
          where: { id: webhookEvent.id },
          data: {
            status: 'PROCESSED',
            processedAt: new Date()
          }
        })

        console.log(`PhonePe payment failed for Order ID: ${merchantOrderId}`)
        
        return NextResponse.json({ 
          success: false, 
          message: "Payment failed",
          orderId: merchantOrderId,
          error: paymentState
        })
      } catch (error: any) {
        console.error('Error updating failed payment:', error)
        
        // Mark webhook event as failed
        await prisma.webhookEvent.update({
          where: { id: webhookEvent.id },
          data: {
            status: 'FAILED',
            errorMessage: error.message || 'Unknown error'
          }
        })

        throw error
      }
      
    } else {
      // Payment pending or other status
      console.log(`PhonePe payment status for Order ID ${merchantOrderId}: ${paymentState}`)
      
      // Keep webhook event as PENDING for retry
      await prisma.webhookEvent.update({
        where: { id: webhookEvent.id },
        data: {
          errorMessage: `Payment status: ${paymentState}`
        }
      })
      
      return NextResponse.json({ 
        success: false, 
        message: "Payment pending",
        orderId: merchantOrderId,
        status: paymentState
      })
    }

  } catch (error) {
    console.error("Error processing PhonePe webhook:", error)
    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    
    return NextResponse.json(
      { 
        success: false,
        error: 'WEBHOOK_PROCESSING_FAILED',
        message: 'Failed to process webhook',
        details: errorMessage
      },
      { status: 500 }
    )
  }
}

// Handle GET requests for webhook verification (optional)
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const challenge = searchParams.get('challenge')
    
    if (challenge) {
      // Return the challenge for webhook verification
      return NextResponse.json({ challenge }, { status: 200 })
    }
    
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  } catch (error) {
    console.error("Error in PhonePe webhook GET:", error)
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }
}

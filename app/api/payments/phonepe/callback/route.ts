import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getPhonePeClient, validatePhonePeConfig } from "@/lib/phonepe-config"
import { sendTicketConfirmationEmail } from "@/lib/resend"
import { createEventRegistrationNotification, createPaymentSuccessNotification, createPaymentFailedNotification } from "@/lib/notifications"
import crypto from "crypto"
import type { Prisma } from "@prisma/client"

export async function GET(request: NextRequest) {
  try {
    // Validate PhonePe configuration
    if (!validatePhonePeConfig()) {
      return NextResponse.json({ 
        error: "PhonePe configuration is not properly set up" 
      }, { status: 500 })
    }

    const searchParams = request.nextUrl.searchParams
    const merchantOrderId = searchParams.get('merchantOrderId')
    const transactionId = searchParams.get('transactionId')
    const code = searchParams.get('code')

    if (!merchantOrderId) {
      return NextResponse.json({ error: "Missing merchant order ID" }, { status: 400 })
    }

    console.log('PhonePe callback received for order:', merchantOrderId)

    // Get PhonePe client
    const phonepeClient = getPhonePeClient()

    // Check payment status with error handling
    let orderStatus;
    try {
      orderStatus = await phonepeClient.getOrderStatus(merchantOrderId)
      console.log('PhonePe order status response:', JSON.stringify(orderStatus, null, 2))
    } catch (phonePeError) {
      console.error('PhonePe API error:', phonePeError)
      
      // Check if this is a "transaction not found" error
      const errorMessage = phonePeError instanceof Error ? phonePeError.message : String(phonePeError)
      const isTransactionNotFoundError = errorMessage.includes('Transaction not found') || 
                                       errorMessage.includes('invalid') || 
                                       errorMessage.includes('old closed transaction') ||
                                       errorMessage.includes('Prisma doesn\'t have information')
      
      if (isTransactionNotFoundError) {
        console.log(`Transaction not found in PhonePe system for order: ${merchantOrderId}`)
        
        // Try to find the payment in our database first
        const existingPayment = await prisma.payment.findFirst({
          where: {
            phonepeMerchantOrderId: merchantOrderId as any,
          },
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
        
        if (existingPayment) {
          console.log(`Found existing payment with status: ${existingPayment.paymentStatus}`)
          
          // If payment exists, redirect based on its status
          if (existingPayment.paymentStatus === "COMPLETED") {
            return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/success?orderId=${merchantOrderId}&paymentId=${existingPayment.id}&transaction_not_found=true`)
          }
          
          if (existingPayment.paymentStatus === "FAILED") {
            return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/failure?orderId=${merchantOrderId}&code=${existingPayment.errorCode || 'TRANSACTION_NOT_FOUND'}&transaction_not_found=true`)
          }
          
          // If still pending, mark it as failed since PhonePe doesn't recognize it
          if (existingPayment.paymentStatus === "PENDING") {
            await prisma.payment.update({
              where: { id: existingPayment.id },
              data: {
                paymentStatus: "FAILED",
                errorCode: "TRANSACTION_NOT_FOUND",
                errorDescription: "Transaction not found in PhonePe system",
                failedAt: new Date(),
              } as any,
            })
            
            return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/failure?orderId=${merchantOrderId}&code=TRANSACTION_NOT_FOUND&transaction_not_found=true`)
          }
        }
        
        // If no payment found, redirect to error with specific message
        return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/error?reason=transaction_not_found_in_phonepe&orderId=${merchantOrderId}`)
      }
      
      // For other PhonePe API errors, rethrow
      throw phonePeError
    }

    // Find the corresponding payment record with a single optimized query
    let payment = await prisma.payment.findFirst({
      where: {
        phonepeMerchantOrderId: merchantOrderId as any,
      },
      include: {
        event: {
          include: {
            club: true
          }
        },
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

    // If no payment found, return error
    if (!payment) {
      console.log(`Payment with PhonePe Merchant Order ID ${merchantOrderId} not found in database.`)
      return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/error?reason=payment_not_found&orderId=${merchantOrderId}`)
    }

    // Check if payment was already processed
    if (payment.paymentStatus !== "PENDING") {
      console.log(`Payment with PhonePe Merchant Order ID ${merchantOrderId} already processed with status: ${payment.paymentStatus}`)
      
      // Redirect based on existing status. If the original payment was initiated from the app
      // (source=app), redirect to the mobile deep link so the user returns to the app.
      const source = request.nextUrl.searchParams.get('source') || request.nextUrl.searchParams.get('origin')
      const appScheme = process.env.NEXT_PUBLIC_APP_SCHEME || process.env.EXPO_SCHEME || 'myapp'

      if (payment.paymentStatus === "COMPLETED") {
        const webUrl = `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/success?orderId=${merchantOrderId}&paymentId=${payment.id}&already_processed=true`
        if (source === 'app') {
          return NextResponse.redirect(`${appScheme}://payment-callback?orderId=${encodeURIComponent(merchantOrderId)}&paymentId=${encodeURIComponent(payment.id)}&status=completed`)
        }
        return NextResponse.redirect(webUrl)
      }

      if (payment.paymentStatus === "FAILED") {
        const webUrl = `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/failure?orderId=${merchantOrderId}&code=${payment.errorCode || 'ALREADY_FAILED'}&already_processed=true`
        if (source === 'app') {
          return NextResponse.redirect(`${appScheme}://payment-callback?orderId=${encodeURIComponent(merchantOrderId)}&status=failed&code=${encodeURIComponent(payment.errorCode || 'ALREADY_FAILED')}`)
        }
        return NextResponse.redirect(webUrl)
      }

      // Pending
      const pendingWebUrl = `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/pending?orderId=${merchantOrderId}&already_processed=true`
      if (source === 'app') {
        return NextResponse.redirect(`${appScheme}://payment-callback?orderId=${encodeURIComponent(merchantOrderId)}&status=pending`)
      }
      return NextResponse.redirect(pendingWebUrl)
    }

    // Process payment based on status
    if (orderStatus.state === 'COMPLETED' || orderStatus.state === 'SUCCESS') {
      // Payment successful - create tickets
      try {
        // Calculate total amount paid (including platform fee) - needed for transaction
        const totalAmountPaid = Number(payment.amount);
        const platformFee = Number(payment.transactionFee || 0);
        const subtotalAmount = Number(payment.netAmount || totalAmountPaid - platformFee);
        
        // Use optimized transaction with reduced timeout
        await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
          // Update payment status
          await tx.payment.update({
            where: { id: payment.id },
            data: {
              paymentStatus: "COMPLETED",
              phonepeTransactionId: transactionId as any,
              completedAt: new Date(),
            } as any,
          })

          // Prepare ticket data and updates in parallel
          const ticketCreations: Prisma.TicketCreateManyInput[] = [];
          const ticketTypeUpdates: Array<{ id: string; increment: number }> = [];

          // Pre-calculate all ticket data efficiently
          for (const item of payment.paymentItems) {
            const itemSubtotal = Number(item.totalPrice);
            const itemPlatformFee = Math.round((itemSubtotal / subtotalAmount) * platformFee);
            const itemTotalAmount = itemSubtotal + itemPlatformFee;
            const amountPerTicket = itemTotalAmount / item.quantity;

            ticketTypeUpdates.push({
              id: item.ticketTypeId,
              increment: item.quantity
            });

            // Generate ticket identifiers
            const timestamp = Date.now();
            const randomSuffix = crypto.randomBytes(4).toString('hex').toUpperCase();
            
            ticketCreations.push({
              userId: payment.userId,
              eventId: payment.eventId!,
              ticketTypeId: item.ticketTypeId,
              paymentId: payment.id,
              ticketNumber: `TKT-${timestamp}-${randomSuffix}`,
              qrCodeData: `EVENT-${payment.eventId}-${timestamp}-${randomSuffix}`,
              amountPaid: amountPerTicket * item.quantity,
              paymentMethod: payment.paymentMethod,
              ticketStatus: "ACTIVE",
              quantity: item.quantity
            } as any);
          }

          // Batch create tickets
          if (ticketCreations.length > 0) {
            await tx.ticket.createMany({ data: ticketCreations });
          }

          // Batch update ticket type counts with optimistic locking
          for (const update of ticketTypeUpdates) {
            // Get current version for optimistic locking
            const ticketType = await tx.ticketType.findUnique({
              where: { id: update.id },
              select: { version: true }
            })

            if (!ticketType) {
              throw new Error(`Ticket type ${update.id} not found`)
            }

            // Update with version check
            const updated = await tx.ticketType.updateMany({
              where: {
                id: update.id,
                version: ticketType.version
              },
              data: {
                soldCount: { increment: update.increment },
                version: { increment: 1 }
              }
            })

            if (updated.count === 0) {
              throw new Error(`Concurrent modification detected for ticket type ${update.id}. Please retry.`)
            }
          }
        }, {
          maxWait: 15000, // Reduced to 15 seconds
          timeout: 15000, // Reduced to 15 seconds
        })

        console.log(`Successfully processed PhonePe payment and created tickets for Order ID: ${merchantOrderId}`)
        
        // Create notification for event registration
        try {
          const eventDate = new Date(payment.event.eventDate).toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          })
          await createEventRegistrationNotification(
            payment.userId, 
            payment.event.title, 
            payment.event.club?.name || 'Club', 
            eventDate
          )
        } catch (notificationError) {
          console.error("Failed to create event registration notification:", notificationError)
          // Don't fail the payment process if notification fails
        }
        
        // Create payment success notification
        try {
          const totalAmount = payment.paymentItems.reduce((sum, item) => sum + Number(item.unitPrice) * item.quantity, 0)
          await createPaymentSuccessNotification(
            payment.userId,
            payment.event.title,
            totalAmount,
            payment.id
          )
        } catch (notificationError) {
          console.error("Failed to create payment success notification:", notificationError)
          // Don't fail the payment process if notification fails
        }
      } catch (transactionError) {
        console.error('Prisma transaction error:', transactionError)
        
        // For transaction errors, mark payment as failed and redirect to error page
        try {
          await prisma.payment.update({
            where: { id: payment.id },
            data: {
              paymentStatus: "FAILED",
              errorCode: "TRANSACTION_ERROR",
              errorDescription: "Failed to create tickets and update payment status",
              failedAt: new Date(),
            } as any,
          })
        } catch (updateError) {
          console.error('Failed to update payment status after transaction error:', updateError)
        }
        
        return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/error?reason=transaction_failed&orderId=${merchantOrderId}`)
      }
      
      // Send ticket confirmation email (non-blocking)
      try {
        // Use payment data we already have instead of fetching tickets again
        const totalQuantity = payment.paymentItems.reduce((sum, item) => sum + item.quantity, 0)
        const totalAmount = Number(payment.amount)
        
        // Send email using existing payment data
        await sendTicketConfirmationEmail({
          userName: payment.user.name || 'Valued Customer',
          userEmail: payment.user.email || '',
          eventName: payment.event.title,
          eventDate: new Date(payment.event.eventDate).toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          }),
          eventTime: payment.event.startTime,
          eventLocation: payment.event.club?.address || 'Location TBD',
          ticketNumber: `TKT-${merchantOrderId}`,
          qrCodeData: `EVENT-${payment.eventId}-${merchantOrderId}`,
          quantity: totalQuantity,
          amountPaid: totalAmount,
          clubName: payment.event.club?.name || 'Club',
          attendeeName: payment.user.name,
          attendeeEmail: payment.user.email
        })
        
        console.log(`Ticket confirmation email sent to ${payment.user.email}`)
      } catch (emailError) {
        console.error('Error sending ticket confirmation email:', emailError)
        // Don't fail the payment process if email fails, just log the error
      }
      
      // Redirect to success page (respect app origin if present)
      const source = request.nextUrl.searchParams.get('source') || request.nextUrl.searchParams.get('origin')
      const appScheme = process.env.NEXT_PUBLIC_APP_SCHEME || process.env.EXPO_SCHEME || 'myapp'
      if (source === 'app') {
        return NextResponse.redirect(`${appScheme}://payment-callback?orderId=${encodeURIComponent(merchantOrderId)}&paymentId=${encodeURIComponent(payment.id)}&status=completed`)
      }

      return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/success?orderId=${merchantOrderId}&paymentId=${payment.id}`)
      
    } else if (orderStatus.state === 'FAILED' || orderStatus.state === 'CANCELLED') {
      // Payment failed
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          paymentStatus: "FAILED",
          phonepeTransactionId: transactionId as any,
          errorCode: code || 'PAYMENT_FAILED',
          errorDescription: (orderStatus as any).responseMessage || 'Payment failed or cancelled',
          failedAt: new Date(),
        } as any,
      })

      console.log(`PhonePe payment failed for Order ID: ${merchantOrderId}`)
      
      // Create payment failure notification
      try {
        const totalAmount = payment.paymentItems.reduce((sum, item) => sum + Number(item.unitPrice) * item.quantity, 0)
        await createPaymentFailedNotification(
          payment.userId,
          payment.event.title,
          totalAmount,
          (orderStatus as any).responseMessage || 'Payment failed or cancelled'
        )
      } catch (notificationError) {
        console.error("Failed to create payment failure notification:", notificationError)
        // Don't fail the payment process if notification fails
      }
      
      // Redirect to failure page
      return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/failure?orderId=${merchantOrderId}&code=${code || 'PAYMENT_FAILED'}`)
      
    } else {
      // Payment pending or other status
      console.log(`PhonePe payment status for Order ID ${merchantOrderId}: ${orderStatus.state}`)
      
      // Redirect to pending page
      return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/pending?orderId=${merchantOrderId}`)
    }

  } catch (error) {
    console.error("Error processing PhonePe callback:", error)
    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    
    // Redirect to error page
    return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/error?reason=${encodeURIComponent(errorMessage)}`)
  }
}

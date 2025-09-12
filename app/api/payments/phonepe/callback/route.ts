import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getPhonePeClient, validatePhonePeConfig } from "@/lib/phonepe-config"
import { sendTicketConfirmationEmail } from "@/lib/resend"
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

    // Find the corresponding payment record
    // First try to find a pending payment
    let payment = await prisma.payment.findFirst({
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

    // If no pending payment found, check if it was already processed
    if (!payment) {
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
        console.log(`Payment with PhonePe Merchant Order ID ${merchantOrderId} already processed with status: ${existingPayment.paymentStatus}`)
        
        // If already completed, redirect to success page
        if (existingPayment.paymentStatus === "COMPLETED") {
          return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/success?orderId=${merchantOrderId}&paymentId=${existingPayment.id}&already_processed=true`)
        }
        
        // If failed, redirect to failure page
        if (existingPayment.paymentStatus === "FAILED") {
          return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/failure?orderId=${merchantOrderId}&code=${existingPayment.errorCode || 'ALREADY_FAILED'}&already_processed=true`)
        }
        
        // For any other status, redirect to pending page
        return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/pending?orderId=${merchantOrderId}&already_processed=true`)
      }

      console.log(`Payment with PhonePe Merchant Order ID ${merchantOrderId} not found in database.`)
      // Redirect to error page with more specific error
      return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/error?reason=payment_not_found&orderId=${merchantOrderId}`)
    }

    // Process payment based on status
    if (orderStatus.state === 'COMPLETED' || orderStatus.state === 'SUCCESS') {
      // Payment successful - create tickets
      try {
        // Calculate total amount paid (including platform fee) - needed for transaction
        const totalAmountPaid = Number(payment.amount);
        const platformFee = Number(payment.transactionFee || 0);
        const subtotalAmount = Number(payment.netAmount || totalAmountPaid - platformFee);
        
        // Use a longer timeout for the transaction (30 seconds instead of default 5)
        await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
          // First, update payment status (quick operation)
          await tx.payment.update({
            where: { id: payment.id },
            data: {
              paymentStatus: "COMPLETED",
              phonepeTransactionId: transactionId as any,
              completedAt: new Date(),
            } as any,
          })

          // Prepare all ticket creation data first (outside the loop for efficiency)
          const ticketCreations: Prisma.TicketCreateManyInput[] = [];
          const ticketTypeUpdates: Array<{ id: string; increment: number }> = [];

          // Pre-calculate all ticket data
          for (const item of payment.paymentItems) {
            const itemSubtotal = Number(item.totalPrice);
            const itemPlatformFee = Math.round((itemSubtotal / subtotalAmount) * platformFee);
            const itemTotalAmount = itemSubtotal + itemPlatformFee;
            const amountPerTicket = itemTotalAmount / item.quantity;

            // Track ticket type updates
            ticketTypeUpdates.push({
              id: item.ticketTypeId,
              increment: item.quantity
            });

            // Generate ticket data for each ticket
            for (let i = 0; i < item.quantity; i++) {
              const ticketNumber = `TKT-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}-${i}`;
              const qrCodeData = `EVENT-${payment.eventId}-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

              ticketCreations.push({
                userId: payment.userId,
                eventId: payment.eventId!,
                ticketTypeId: item.ticketTypeId,
                paymentId: payment.id,
                ticketNumber: ticketNumber,
                qrCodeData: qrCodeData,
                amountPaid: amountPerTicket,
                paymentMethod: payment.paymentMethod,
                ticketStatus: "ACTIVE",
                quantity: 1
              } as any);
            }
          }

          // Create all tickets in a single batch operation
          if (ticketCreations.length > 0) {
            await tx.ticket.createMany({
              data: ticketCreations
            });
          }

          // Update all ticket type counts in batch
          for (const update of ticketTypeUpdates) {
            await tx.ticketType.update({
              where: { id: update.id },
              data: { soldCount: { increment: update.increment } },
            });
          }
        }, {
          maxWait: 30000, // 30 seconds
          timeout: 30000, // 30 seconds
        })

        console.log(`Successfully processed PhonePe payment and created tickets for Order ID: ${merchantOrderId}`)
      } catch (transactionError) {
        console.error('Prisma transaction error:', transactionError)
        
        // Check if this is a transaction connection error
        const transactionErrorMessage = transactionError instanceof Error ? transactionError.message : String(transactionError)
        const isTransactionError = transactionErrorMessage.includes('Transaction not found') || 
                                  transactionErrorMessage.includes('old closed transaction') ||
                                  transactionErrorMessage.includes('Prisma doesn\'t have information') ||
                                  transactionErrorMessage.includes('disconnecting') ||
                                  transactionErrorMessage.includes('connection')
        
        if (isTransactionError) {
          console.log(`Transaction error occurred, trying to update payment status without transaction`)
          
          // Try to update payment status outside of transaction
          try {
            await prisma.payment.update({
              where: { id: payment.id },
              data: {
                paymentStatus: "COMPLETED",
                phonepeTransactionId: transactionId as any,
                completedAt: new Date(),
              } as any,
            })
            
            console.log(`Payment status updated successfully for Order ID: ${merchantOrderId}`)
            
            // Try to create tickets outside of transaction as fallback
            try {
              console.log(`Attempting to create tickets outside of transaction for Order ID: ${merchantOrderId}`)
              
              // Calculate total amount paid (including platform fee)
              const totalAmountPaid = Number(payment.amount);
              const platformFee = Number(payment.transactionFee || 0);
              const subtotalAmount = Number(payment.netAmount || totalAmountPaid - platformFee);
              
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
                  
                  await prisma.ticket.create({
                    data: {
                      userId: payment.userId,
                      eventId: payment.eventId!,
                      ticketTypeId: item.ticketTypeId,
                      paymentId: payment.id,
                      ticketNumber: ticketNumber,
                      qrCodeData: qrCodeData,
                      amountPaid: amountPerTicket,
                      paymentMethod: payment.paymentMethod,
                      ticketStatus: "ACTIVE",
                      quantity: 1
                    } as any,
                  })
                }
                
                // Update ticket type sold count
                await prisma.ticketType.update({
                  where: { id: item.ticketTypeId },
                  data: { soldCount: { increment: item.quantity } },
                })
              }
              
              console.log(`Successfully created tickets outside of transaction for Order ID: ${merchantOrderId}`)
              
              // Try to send ticket confirmation email
              try {
                const tickets = await prisma.ticket.findMany({
                  where: { paymentId: payment.id },
                  include: {
                    event: {
                      include: { club: true }
                    },
                    user: true,
                    ticketType: true
                  }
                })
                
                if (tickets.length > 0) {
                  const ticket = tickets[0]
                  const totalQuantity = tickets.reduce((sum, t) => sum + t.quantity, 0)
                  const totalAmount = tickets.reduce((sum, t) => sum + Number(t.amountPaid), 0)
                  
                  await sendTicketConfirmationEmail({
                    userName: payment.user.name || 'Valued Customer',
                    userEmail: payment.user.email || '',
                    eventName: ticket.event.title,
                    eventDate: new Date(ticket.event.eventDate).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    }),
                    eventTime: ticket.event.startTime,
                    eventLocation: ticket.event.club.address || 'Location TBD',
                    ticketNumber: ticket.ticketNumber,
                    qrCodeData: ticket.qrCodeData,
                    quantity: totalQuantity,
                    amountPaid: totalAmount,
                    clubName: ticket.event.club.name,
                    attendeeName: ticket.attendeeName,
                    attendeeEmail: ticket.attendeeEmail
                  })
                  
                  console.log(`Ticket confirmation email sent to ${payment.user.email}`)
                }
              } catch (emailError) {
                console.error('Error sending ticket confirmation email:', emailError)
              }
              
              // Redirect to success page with tickets created
              return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/success?orderId=${merchantOrderId}&paymentId=${payment.id}&tickets_created_fallback=true`)
              
            } catch (ticketCreationError) {
              console.error('Failed to create tickets outside of transaction:', ticketCreationError)
              
              // Redirect to success page but indicate tickets need manual creation
              return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/success?orderId=${merchantOrderId}&paymentId=${payment.id}&tickets_creation_failed=true&manual_intervention_required=true`)
            }
          } catch (updateError) {
            console.error('Failed to update payment status:', updateError)
            // Redirect to error page
            return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/error?reason=payment_update_failed&orderId=${merchantOrderId}`)
          }
        }
        
        // Re-throw other transaction errors
        throw transactionError
      }
      
      // Send ticket confirmation email
      try {
        // Fetch the created tickets with full details
        const tickets = await prisma.ticket.findMany({
          where: { paymentId: payment.id },
          include: {
            event: {
              include: {
                club: true
              }
            },
            user: true,
            ticketType: true
          }
        })
        
        if (tickets.length > 0) {
          // Send email for each ticket (or group by user if multiple tickets)
          const ticket = tickets[0] // Use first ticket as reference
          const totalQuantity = tickets.reduce((sum, t) => sum + t.quantity, 0)
          const totalAmount = tickets.reduce((sum, t) => sum + Number(t.amountPaid), 0)
          
          await sendTicketConfirmationEmail({
            userName: payment.user.name || 'Valued Customer',
            userEmail: payment.user.email || '',
            eventName: ticket.event.title,
            eventDate: new Date(ticket.event.eventDate).toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            }),
            eventTime: ticket.event.startTime,
            eventLocation: ticket.event.club.address || 'Location TBD',
            ticketNumber: ticket.ticketNumber,
            qrCodeData: ticket.qrCodeData,
            quantity: totalQuantity,
            amountPaid: totalAmount,
            clubName: ticket.event.club.name,
            attendeeName: ticket.attendeeName,
            attendeeEmail: ticket.attendeeEmail
          })
          
          console.log(`Ticket confirmation email sent to ${payment.user.email}`)
        }
      } catch (emailError) {
        console.error('Error sending ticket confirmation email:', emailError)
        // Don't fail the payment process if email fails, just log the error
      }
      
      // Redirect to success page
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

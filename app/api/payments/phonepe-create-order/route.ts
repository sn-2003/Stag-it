import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUser } from "@/lib/auth-helper"
import crypto from "crypto"
import { getPhonePeClient, getPhonePeConfig, validatePhonePeConfig } from "@/lib/phonepe-config"
import { StandardCheckoutPayRequest, CreateSdkOrderRequest } from '@/lib/phonepe-sdk';
import { Prisma } from "@prisma/client"
import { createEventRegistrationNotification } from "@/lib/notifications"

const eventWithClubAndTicketsQuery = Prisma.validator<Prisma.EventDefaultArgs>()({
  include: {
    ticketTypes: {
      select: {
        id: true,
        name: true,
        description: true,
        price: true,
        maxQuantity: true,
        soldCount: true,
        isActive: true,
        eventId: true,
        createdAt: true,
        updatedAt: true,
      },
    },
    club: {
      select: {
        id: true,
        name: true,
        isPaymentEnabled: true,
      },
    },
    _count: {
      select: {
        tickets: true,
      },
    },
  },
})

type EventWithClubAndTickets = Prisma.EventGetPayload<typeof eventWithClubAndTicketsQuery>

export async function POST(request: NextRequest) {
  try {
    // Validate PhonePe configuration
    if (!validatePhonePeConfig()) {
      return NextResponse.json({ 
        error: "PhonePe configuration is not properly set up", 
        details: "Please configure PhonePe credentials in environment variables" 
      }, { status: 500 })
    }

    const { amount, eventId, userId, ticketTypeId, quantity = 1, tickets, subtotalAmount, platformFee, platformFeeRate, idempotencyKey, origin } = await request.json()
    
    if (!eventId) {
      return NextResponse.json({ error: "Event ID is required" }, { status: 400 })
    }
    
    // Verify user authentication
    const user = await getCurrentUser(request);
    
    if (!user) {
      return NextResponse.json({ error: "Unauthorized - No session" }, { status: 401 })
    }

    // Use the user ID if userId is not provided
    const effectiveUserId = userId || user.id
    const userEmail = user.email
    
    if (!effectiveUserId && !userEmail) {
      return NextResponse.json({ 
        error: "No user identification available"
      }, { status: 400 })
    }
    
    if (userId && user.id !== userId) {
      return NextResponse.json({ error: "Unauthorized - User ID mismatch" }, { status: 403 })
    }

    // Check for idempotency key - return existing payment if found
    if (idempotencyKey) {
      const existingPayment = await prisma.payment.findUnique({
        where: { idempotencyKey },
        select: {
          id: true,
          paymentStatus: true,
          phonepeMerchantOrderId: true,
          amount: true,
          currency: true,
        }
      })

      if (existingPayment) {
        console.log(`Idempotent request detected for key: ${idempotencyKey}, returning existing payment`)
        return NextResponse.json({
          success: true,
          data: {
            paymentId: existingPayment.id,
            merchantOrderId: existingPayment.phonepeMerchantOrderId,
            amount: existingPayment.amount,
            currency: existingPayment.currency,
            idempotent: true
          }
        })
      }
    }

    // Get event details with club information
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      ...eventWithClubAndTicketsQuery,
    })

    if (!event || !event.club) {
      return NextResponse.json({ error: "Event or club not found" }, { status: 404 })
    }

    // Check if this is a retry attempt
    const isRetry = request.nextUrl.searchParams.get('retry') === 'true';
    let existingPaymentId = request.nextUrl.searchParams.get('paymentId');
    
    // If this is a retry, get the existing payment
    if (isRetry && existingPaymentId) {
      const existingPayment = await prisma.$queryRaw<Array<{
        id: string
        payment_status: string
        retry_attempts: number | null
        last_retry_attempt: Date | null
      }>>`
        SELECT id, payment_status, retry_attempts, last_retry_attempt
        FROM payments
        WHERE id = ${existingPaymentId}::uuid
        AND user_id = ${effectiveUserId}::uuid
        AND payment_status = 'FAILED'
        AND (retry_attempts IS NULL OR retry_attempts < 3)
        LIMIT 1
      `

      if (existingPayment && existingPayment.length > 0) {
        const payment = existingPayment[0];
        const now = new Date();
        const lastAttempt = payment.last_retry_attempt ? new Date(payment.last_retry_attempt) : null;
        const minRetryTime = lastAttempt ? new Date(lastAttempt.getTime() + 15 * 60 * 1000) : now;
        
        if (now < minRetryTime) {
          const minutesLeft = Math.ceil((minRetryTime.getTime() - now.getTime()) / (60 * 1000));
          return NextResponse.json({
            success: false,
            error: 'RETRY_TOO_SOON',
            message: `Please wait ${minutesLeft} minutes before retrying`,
            retryAfter: minRetryTime.toISOString()
          }, { status: 429 });
        }
      }
    }

    // Get PhonePe client
    const phonepeClient = getPhonePeClient();
    const phonepeConfig = getPhonePeConfig();

    // Prepare ticket type IDs for validation
    const ticketTypeIds: string[] = []
    if (tickets && tickets.length > 0) {
      ticketTypeIds.push(...tickets.map((t: any) => t.ticketTypeId))
    } else if (ticketTypeId) {
      ticketTypeIds.push(ticketTypeId)
    }

    // Use pessimistic locking transaction to check availability and validate tickets
    let validatedTickets: Array<{
      ticketTypeId: string
      quantity: number
      ticketType: any
    }> = []

    try {
      await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
        // Lock ticket types for update to prevent race conditions
        if (ticketTypeIds.length > 0) {
          // Use Prisma.sql + Prisma.join to bind each UUID as a parameter and build ARRAY[$1,$2]::uuid[]
          const idParams = ticketTypeIds.map((id) => Prisma.sql`${id}`)
          const sql = Prisma.sql`
            SELECT
              id,
              name,
              "maxQuantity" as "max_quantity",
              "soldCount" as "sold_count",
              price,
              description,
              "isActive" as "is_active",
              version
            FROM ticket_types
            -- Compare as text to avoid postgres text=uuid operator issues when parameters are bound
            WHERE id::text = ANY(ARRAY[${Prisma.join(idParams, Prisma.sql`,`)}]::text[])
            FOR UPDATE
          `
          const lockedTicketTypes = await tx.$queryRaw<Array<{
            id: string
            name: string
            max_quantity: number | null
            sold_count: number
            price: any
            description: string | null
            is_active: boolean
            version: number
          }>>(sql as any)

          // Validate and check availability with locks held
          if (tickets && tickets.length > 0) {
            for (const ticket of tickets) {
              const ticketType = lockedTicketTypes.find((tt: any) => tt.id === ticket.ticketTypeId)
              if (!ticketType) {
                throw new Error(`Invalid ticket type: ${ticket.ticketTypeId}`)
              }

              if (!ticketType.is_active) {
                throw new Error(`Ticket type ${ticketType.name} is not active`)
              }

              // Check availability with lock held (prevents race conditions)
              if (ticketType.max_quantity !== null && 
                  ticketType.sold_count + ticket.quantity > ticketType.max_quantity) {
                throw new Error(`Not enough ${ticketType.name} tickets available`)
              }

              validatedTickets.push({
                ticketTypeId: ticket.ticketTypeId,
                quantity: ticket.quantity,
                ticketType: {
                  id: ticketType.id,
                  name: ticketType.name,
                  price: ticketType.price,
                  maxQuantity: ticketType.max_quantity,
                  soldCount: ticketType.sold_count,
                  version: ticketType.version,
                }
              })
            }
          } else if (ticketTypeId) {
            const ticketType = lockedTicketTypes.find((tt: any) => tt.id === ticketTypeId)
            if (!ticketType) {
              throw new Error("Invalid ticket type")
            }

            if (!ticketType.is_active) {
              throw new Error(`Ticket type ${ticketType.name} is not active`)
            }

            // Check availability with lock held
            if (ticketType.max_quantity !== null && 
                ticketType.sold_count + quantity > ticketType.max_quantity) {
              throw new Error("Not enough tickets available")
            }

            validatedTickets.push({
              ticketTypeId,
              quantity,
              ticketType: {
                id: ticketType.id,
                name: ticketType.name,
                price: ticketType.price,
                maxQuantity: ticketType.max_quantity,
                soldCount: ticketType.sold_count,
                version: ticketType.version,
              }
            })
          }
        }
      }, {
        isolationLevel: 'Serializable'
      })
    } catch (error: any) {
      console.error('Error validating tickets with pessimistic locking:', error)
      return NextResponse.json(
        { error: error.message || "Failed to validate ticket availability" },
        { status: 400 }
      )
    }


    // Create merchant order ID
    const merchantOrderId = `order_${Date.now()}_${crypto.randomBytes(8).toString("hex")}`
    
    // Calculate amount based on ticket types
    let subtotal = 0;
    let platformFeeAmount = 0;
    let calculatedAmount = 0;
    
    if (validatedTickets.length > 0) {
      // Calculate subtotal from all ticket types
      for (const ticket of validatedTickets) {
        let ticketPrice = 0;
        
        if (typeof ticket.ticketType.price === 'number') {
          ticketPrice = ticket.ticketType.price;
        } else if (ticket.ticketType.price && typeof ticket.ticketType.price === 'object' && 'toNumber' in ticket.ticketType.price) {
          // Handle Decimal.js or similar object
          ticketPrice = ticket.ticketType.price.toNumber();
        } else {
          // Fallback to parsing as number
          ticketPrice = Number(ticket.ticketType.price) || 0;
        }
        
        subtotal += Math.max(0, ticketPrice) * ticket.quantity;
      }
      
      // Calculate platform fee
      if (platformFee !== undefined && platformFeeRate !== undefined) {
        // Use provided platform fee from frontend
        platformFeeAmount = Number(platformFee);
        calculatedAmount = subtotal + platformFeeAmount;
      } else {
        // Calculate platform fee (3% default)
        const defaultPlatformFeeRate = 0.03;
        platformFeeAmount = Math.round(subtotal * defaultPlatformFeeRate);
        calculatedAmount = subtotal + platformFeeAmount;
      }
      
      console.log('Calculated amount with platform fee:', { 
        tickets: validatedTickets.map(t => ({ id: t.ticketType.id, name: t.ticketType.name, quantity: t.quantity, price: t.ticketType.price })),
        subtotal,
        platformFeeAmount,
        platformFeeRate: platformFeeRate || 0.03,
        calculatedAmount 
      });
    } else {
      // If no ticket types, use the provided amount or default to 100 INR
      subtotal = amount && !isNaN(Number(amount)) 
        ? Number(amount) 
        : 100; // Default to 100 INR
      
      // Calculate platform fee for single amount
      const defaultPlatformFeeRate = 0.03;
      platformFeeAmount = Math.round(subtotal * defaultPlatformFeeRate);
      calculatedAmount = subtotal + platformFeeAmount;
      
      console.warn('No ticket types specified, using provided/default amount with platform fee:', { subtotal, platformFeeAmount, calculatedAmount });
    }

    // Handle free ticket purchases - bypass payment gateway if total is 0
    const isFreePurchase = calculatedAmount === 0;
    
    if (isFreePurchase) {
      console.log('Free ticket purchase detected - bypassing payment gateway');
      
      // Create payment record with COMPLETED status for free purchases
      const freePayment = await prisma.payment.create({
        data: {
          userId: effectiveUserId,
          eventId,
          amount: 0,
          currency: 'INR',
          paymentMethod: 'FREE',
          paymentStatus: 'COMPLETED',
          phonepeMerchantOrderId: merchantOrderId as any,
          transactionFee: 0,
          netAmount: 0,
          retryAttempts: 0,
        },
        select: { id: true },
      });

      // Create payment items for free tickets
      const paymentItemsData = validatedTickets.map(ticket => ({
        paymentId: freePayment.id,
        ticketTypeId: ticket.ticketTypeId,
        quantity: ticket.quantity,
        unitPrice: 0,
        totalPrice: 0,
      }));

      await prisma.paymentItem.createMany({
        data: paymentItemsData,
      });

      // Create tickets directly for free purchase (one per ticket type with quantity)
      const ticketsData = [];
      for (const ticket of validatedTickets) {
        const timestamp = Date.now();
        const randomSuffix = crypto.randomBytes(4).toString('hex').toUpperCase();
        
        ticketsData.push({
          userId: effectiveUserId,
          eventId,
          ticketTypeId: ticket.ticketTypeId,
          paymentId: freePayment.id,
          ticketNumber: `FREE-${timestamp}-${randomSuffix}`,
          qrCodeData: `FREE-TICKET-${eventId}-${timestamp}-${randomSuffix}`,
          purchaseDate: new Date(),
          amountPaid: 0,
          paymentMethod: 'FREE',
          ticketStatus: 'ACTIVE' as const,
          quantity: ticket.quantity
        } as any);
      }

      await prisma.ticket.createMany({
        data: ticketsData,
      });

      // Update ticket type sold counts with optimistic locking
      for (const ticket of validatedTickets) {
        const ticketType = await prisma.ticketType.findUnique({
          where: { id: ticket.ticketTypeId },
          select: { version: true }
        })

        if (!ticketType) {
          throw new Error(`Ticket type ${ticket.ticketTypeId} not found`)
        }

        const updated = await prisma.ticketType.updateMany({
          where: {
            id: ticket.ticketTypeId,
            version: ticketType.version
          },
          data: {
            soldCount: { increment: ticket.quantity },
            version: { increment: 1 }
          }
        })

        if (updated.count === 0) {
          throw new Error(`Concurrent modification detected for ticket type ${ticket.ticketTypeId}`)
        }
      }

      // Update event registration count
      await prisma.event.update({
        where: { id: eventId },
        data: { currentRegistrations: { increment: validatedTickets.reduce((sum, t) => sum + t.quantity, 0) } },
      });

      // Create notification for free event registration
      try {
        const eventDate = new Date(event.eventDate).toLocaleDateString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        })
        await createEventRegistrationNotification(
          effectiveUserId, 
          event.title, 
          event.club?.name || 'Club', 
          eventDate
        )
      } catch (notificationError) {
        console.error("Failed to create event registration notification for free tickets:", notificationError)
        // Don't fail the ticket creation if notification fails
      }

      return NextResponse.json({
        success: true,
        isFree: true,
        paymentId: freePayment.id,
        message: 'Free tickets confirmed successfully',
        redirectUrl: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/success?paymentId=${freePayment.id}`
      });
    }

    // Ensure amount is a positive integer (PhonePe expects amount in paisa)
    const amountInPaisa = Math.max(100, Math.round(calculatedAmount * 100)); // Minimum 1 INR
    
    if (isNaN(amountInPaisa) || amountInPaisa <= 0) {
      console.error('Invalid amount calculated:', { amount, calculatedAmount, amountInPaisa });
      return NextResponse.json(
        { error: 'Invalid amount specified for payment' },
        { status: 400 }
      );
    }

    // Create PhonePe payment request using builder pattern
    // Append origin/source if provided so callback can redirect back to app when needed
    const redirectUrlWithOrderId = `${phonepeConfig.REDIRECT_URL}?merchantOrderId=${merchantOrderId}${origin ? `&source=${encodeURIComponent(origin)}` : ''}`

    // Create PhonePe payment request using builder pattern
    const paymentRequest = StandardCheckoutPayRequest.builder()
      .merchantOrderId(merchantOrderId)
      .amount(amountInPaisa)
      .redirectUrl(redirectUrlWithOrderId)
      .build();

    // Create payment record in database
    let payment;
    if (isRetry && existingPaymentId) {
      payment = await prisma.payment.update({
        where: {
          id: existingPaymentId,
          userId: effectiveUserId,
          paymentStatus: 'FAILED',
        },
        data: {
          paymentStatus: 'PENDING',
          phonepeMerchantOrderId: merchantOrderId as any,
          amount: calculatedAmount, // Update with new total including platform fee
          transactionFee: platformFeeAmount, // Update platform fee
          netAmount: subtotal, // Update subtotal
          retryAttempts: { increment: 1 },
          lastRetryAttempt: new Date(),
          errorCode: null,
          errorDescription: null,
        } as any,
        select: { id: true },
      });
    } else {
      payment = await prisma.payment.create({
        data: {
          userId: effectiveUserId,
          eventId: event.id,
          amount: calculatedAmount, // Total amount including platform fee
          currency: 'INR',
          paymentMethod: 'phonepe',
          paymentStatus: 'PENDING',
          idempotencyKey: idempotencyKey || undefined, // Store idempotency key
          phonepeMerchantOrderId: merchantOrderId as any,
          transactionFee: platformFeeAmount, // Store platform fee in transactionFee field
          netAmount: subtotal, // Store subtotal in netAmount field
        } as any,
        select: { id: true },
      });
    }

    // Create PaymentItems for all ticket types in batch
    if (validatedTickets.length > 0) {
      const paymentItems = validatedTickets.map(ticket => {
        const unitPrice = typeof ticket.ticketType.price === 'number' 
          ? ticket.ticketType.price 
          : Number(ticket.ticketType.price);
        
        return {
          paymentId: payment.id,
          ticketTypeId: ticket.ticketTypeId,
          quantity: ticket.quantity,
          unitPrice: unitPrice,
          totalPrice: unitPrice * ticket.quantity,
        };
      });
      
      await prisma.paymentItem.createMany({
        data: paymentItems
      });
    }

    // Initiate PhonePe payment
    try {
      const paymentResponse = await phonepeClient.pay(paymentRequest);
      console.log('PhonePe payment initiated successfully for order:', merchantOrderId);

      return NextResponse.json({
        success: true,
        data: {
          merchantOrderId: merchantOrderId,
          paymentId: payment.id,
          amount: amountInPaisa,
          currency: 'INR',
          redirectUrl: paymentResponse.redirectUrl,
          platformFee: platformFeeAmount,
          subtotal: subtotal,
          totalAmount: calculatedAmount
        },
      });
    } catch (error) {
      console.error('PhonePe payment creation failed:', error);
      return NextResponse.json({
        success: false,
        error: 'Failed to create PhonePe payment',
        details: (error as any).message || 'Unknown error'
      }, { status: 500 });
    }
  } catch (error) {
    console.error('Error creating PhonePe order:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'ORDER_CREATION_FAILED',
        message: 'Failed to create order',
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}

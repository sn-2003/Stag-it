import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth.config"
import crypto from "crypto"
import { getPhonePeClient, getPhonePeConfig, validatePhonePeConfig } from "@/lib/phonepe-config"
import { StandardCheckoutPayRequest, CreateSdkOrderRequest } from 'pg-sdk-node';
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

    const { amount, eventId, userId, ticketTypeId, quantity = 1, tickets, subtotalAmount, platformFee, platformFeeRate } = await request.json()
    
    if (!eventId) {
      return NextResponse.json({ error: "Event ID is required" }, { status: 400 })
    }
    
    // Verify user authentication
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized - No session" }, { status: 401 })
    }

    // Use the session user ID if userId is not provided
    const effectiveUserId = userId || session.user.id
    const userEmail = session.user.email
    
    if (!effectiveUserId && !userEmail) {
      return NextResponse.json({ 
        error: "No user identification available"
      }, { status: 400 })
    }
    
    if (userId && session.user.id !== userId) {
      return NextResponse.json({ error: "Unauthorized - User ID mismatch" }, { status: 403 })
    }

    // Get event details with club information and check existing tickets in parallel
    const [event, existingTicket] = await Promise.all([
      prisma.event.findUnique({
        where: { id: eventId },
        ...eventWithClubAndTicketsQuery,
      }),
      prisma.ticket.findFirst({
        where: {
          userId: effectiveUserId,
          eventId
        }
      })
    ])

    if (!event || !event.club) {
      return NextResponse.json({ error: "Event or club not found" }, { status: 404 })
    }

    if (existingTicket) {
      return NextResponse.json({ error: "You already have a ticket for this event" }, { status: 400 })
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

    // Validate ticket types
    let validatedTickets = []
    if (tickets && tickets.length > 0) {
      // Handle multiple tickets
      for (const ticket of tickets) {
        const ticketType = event.ticketTypes.find((tt: { id: string }) => tt.id === ticket.ticketTypeId)
        if (!ticketType) {
          return NextResponse.json({ error: `Invalid ticket type: ${ticket.ticketTypeId}` }, { status: 400 })
        }

        // Check availability
        if (ticketType.maxQuantity && ticketType.soldCount + ticket.quantity > ticketType.maxQuantity) {
          return NextResponse.json({ error: `Not enough ${ticketType.name} tickets available` }, { status: 400 })
        }
        
        validatedTickets.push({ ...ticket, ticketType })
      }
    } else if (ticketTypeId) {
      // Handle single ticket (backward compatibility)
      const ticketType = event.ticketTypes.find((tt: { id: string }) => tt.id === ticketTypeId)
      if (!ticketType) {
        return NextResponse.json({ error: "Invalid ticket type" }, { status: 400 })
      }

      // Check availability
      if (ticketType.maxQuantity && ticketType.soldCount + quantity > ticketType.maxQuantity) {
        return NextResponse.json({ error: "Not enough tickets available" }, { status: 400 })
      }
      
      validatedTickets.push({ ticketTypeId, quantity, ticketType })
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

      // Update ticket type sold counts
      for (const ticket of validatedTickets) {
        await prisma.ticketType.update({
          where: { id: ticket.ticketTypeId },
          data: { soldCount: { increment: ticket.quantity } },
        });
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
    const redirectUrlWithOrderId = `${phonepeConfig.REDIRECT_URL}?merchantOrderId=${merchantOrderId}`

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

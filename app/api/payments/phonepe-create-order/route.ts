import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth.config"
import crypto from "crypto"
import { getPhonePeClient, getPhonePeConfig, validatePhonePeConfig } from "@/lib/phonepe-config"
import { StandardCheckoutPayRequest, CreateSdkOrderRequest } from 'pg-sdk-node';
import { Prisma } from "@prisma/client"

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

    // Check if user already has a ticket
    const existingTicket = await prisma.ticket.findFirst({
      where: {
        userId: effectiveUserId,
        eventId
      }
    })

    if (existingTicket) {
      return NextResponse.json({ error: "You already have a ticket for this event" }, { status: 400 })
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

    // Ensure amount is a positive integer (PhonePe expects amount in paisa)
    const amountInPaisa = Math.max(100, Math.round(calculatedAmount * 100)); // Minimum 1 INR
    
    if (isNaN(amountInPaisa) || amountInPaisa <= 0) {
      console.error('Invalid amount calculated:', { amount, calculatedAmount, amountInPaisa });
      return NextResponse.json(
        { error: 'Invalid amount specified for payment' },
        { status: 400 }
      );
    }

    console.log('Creating PhonePe order with amount:', {
      originalAmount: amount,
      subtotal,
      platformFeeAmount,
      calculatedAmount,
      amountInPaisa,
      validatedTickets: validatedTickets.map(t => ({ id: t.ticketType.id, name: t.ticketType.name, quantity: t.quantity, price: t.ticketType.price }))
    });

    // Create PhonePe payment request using builder pattern
    const paymentRequest = StandardCheckoutPayRequest.builder()
      .merchantOrderId(merchantOrderId)
      .amount(amountInPaisa)
      .redirectUrl(phonepeConfig.REDIRECT_URL)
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

    // Create PaymentItems for all ticket types
    if (validatedTickets.length > 0) {
      for (const ticket of validatedTickets) {
        const unitPrice = typeof ticket.ticketType.price === 'number' 
          ? ticket.ticketType.price 
          : Number(ticket.ticketType.price);
        
        await prisma.paymentItem.create({
          data: {
            paymentId: payment.id,
            ticketTypeId: ticket.ticketTypeId,
            quantity: ticket.quantity,
            unitPrice: unitPrice,
            totalPrice: unitPrice * ticket.quantity,
          },
        });
      }
    }

    // Initiate PhonePe payment
    console.log('=== PHONEPE PAYMENT REQUEST DEBUG ===');
    console.log('Creating PhonePe payment with request:', {
      merchantOrderId: paymentRequest.merchantOrderId,
      amount: paymentRequest.amount,
      paymentFlow: (paymentRequest as any).paymentFlow,
      merchantId: (paymentRequest as any).merchantId,
      transactionId: (paymentRequest as any).transactionId
    });
    
    // Validate payment request structure
    console.log('Payment request validation:', {
      hasMerchantOrderId: !!paymentRequest.merchantOrderId,
      hasAmount: !!paymentRequest.amount,
      amountType: typeof paymentRequest.amount,
      amountValue: paymentRequest.amount
    });
    
    try {
      console.log('Calling phonepeClient.pay()...');
      const paymentResponse = await phonepeClient.pay(paymentRequest);
      console.log('PhonePe payment response:', {
        success: true,
        redirectUrl: paymentResponse.redirectUrl ? 'PRESENT' : 'MISSING',
        merchantOrderId: (paymentResponse as any).merchantOrderId || 'N/A',
        responseKeys: Object.keys(paymentResponse),
        fullResponse: JSON.stringify(paymentResponse, null, 2)
      });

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
      console.error('Error details:', {
        message: (error as any).message,
        code: (error as any).code,
        type: (error as any).type,
        httpStatusCode: (error as any).httpStatusCode,
        data: (error as any).data
      });
      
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

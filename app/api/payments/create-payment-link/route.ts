import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { z } from "zod"
import crypto from "crypto"
import { PaymentStatus } from "@prisma/client"

// Validate the payment link URL
const paymentLinkSchema = z.string().url().startsWith('https://rzp.io/i/')

// Define types for better type safety
interface TicketRequest {
  ticketTypeId: string;
  quantity: number;
  price: number;
}

interface CreatePaymentRequest {
  amount: number;
  eventId: string;
  userId: string;
  tickets: TicketRequest[];
  userProfile?: any;
}

export async function POST(request: Request) {
  try {
    // Verify authentication
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Please log in to continue" }, 
        { status: 401 }
      );
    }

    // Validate request body
    const body = await request.json();
    if (!body || !body.amount || !body.eventId || !body.userId || !body.tickets?.length) {
      return NextResponse.json(
        { success: false, error: "Missing required fields" },
        { status: 400 }
      );
    }

    const { 
      amount, 
      eventId, 
      userId, 
      tickets,
      userProfile 
    } = body as CreatePaymentRequest;

    // Get event and club details
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        club: {
          select: {
            id: true,
            name: true,
            razorpayKeyId: true,
            razorpayKeySecret: true,
            razorpayAccountId: true,
            razorpayAccessToken: true,
            razorpayRefreshToken: true,
            razorpayTokenExpiresAt: true,
            razorpayOauthSetupComplete: true,
            isPaymentEnabled: true,
          },
        },
        ticketTypes: {
          where: {
            id: { in: tickets.map((t: { ticketTypeId: string }) => t.ticketTypeId) },
            isActive: true
          },
          select: { 
            id: true, 
            name: true, 
            price: true,
            maxQuantity: true,
            soldCount: true
          },
        },
      },
    })

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }

    if (!event.club) {
      return NextResponse.json({ error: "Club not found" }, { status: 404 })
    }

    // Check if payment is enabled for this club
    if (!event.club?.isPaymentEnabled) {
      return NextResponse.json(
        { error: "Payments are not enabled for this club" },
        { status: 400 }
      )
    }

    // Get the payment link from the club's payment settings
    const paymentLink = `https://rzp.io/i/${event.club.razorpayAccountId}`
    
    // Validate the payment link format
    try {
      paymentLinkSchema.parse(paymentLink)
    } catch (error) {
      return NextResponse.json(
        { error: "Invalid payment link format" },
        { status: 400 }
      )
    }

    // Validate ticket quantities and availability
    for (const ticket of tickets) {
      const ticketType = event.ticketTypes.find(tt => tt.id === ticket.ticketTypeId)
      if (!ticketType) {
        throw new Error(`Ticket type ${ticket.ticketTypeId} not found`)
      }
      
      if (ticketType.maxQuantity !== null && 
          (ticketType.soldCount + ticket.quantity) > ticketType.maxQuantity) {
        throw new Error(`Not enough ${ticketType.name} tickets available`)
      }
    }

    // Type for the payment items data (using type instead of interface for consistency)
    type PaymentItemData = {
      paymentId: string;
      ticketTypeId: string;
      quantity: number;
      unitPrice: number;
      totalPrice: number;
      createdAt: Date;
      updatedAt: Date;
    };

    // Type for the payment with items response
    type PaymentWithItems = {
      id: string;
      userId: string;
      eventId: string;
      amount: number;
      currency: string;
      paymentMethod: string;
      paymentStatus: PaymentStatus;
      paymentItems: Array<{
        id: string;
        ticketTypeId: string;
        quantity: number;
        unitPrice: number;
        totalPrice: number;
        ticketType: {
          id: string;
          name: string;
          description: string | null;
          price: number;
        };
      }>;
    }

    // Calculate total amount from tickets to verify against provided amount
    const calculatedAmount = tickets.reduce(
      (sum, ticket) => sum + (ticket.price * ticket.quantity), 
      0
    );

    // Verify calculated amount matches provided amount
    if (Math.abs(calculatedAmount - amount) > 0.01) {
      return NextResponse.json(
        { 
          success: false, 
          error: "Amount mismatch",
          details: "The calculated amount from tickets doesn't match the provided amount"
        },
        { status: 400 }
      );
    }

    // Create payment record with retry handling
    let payment;
    const MAX_RETRIES = 3;
    let attempts = 0;
    let lastError: Error | null = null;

    while (attempts < MAX_RETRIES) {
      try {
        payment = await prisma.payment.create({
          data: {
            userId,
            eventId,
            amount: amount,
            currency: "INR",
            paymentMethod: 'razorpay_link',
            paymentStatus: PaymentStatus.PENDING,
            transactionFee: 0, // Will be updated after Razorpay fee calculation
            netAmount: amount, // Initial net amount, will be updated after fee deduction
            retryAttempts: attempts,
            lastRetryAttempt: new Date(),
            failedAt: null,
            errorCode: null,
            errorDescription: null,
          },
        });
        break; // Success, exit retry loop
      } catch (error) {
        lastError = error as Error;
        attempts++;
        
        // Log the error
        console.error(`Payment creation attempt ${attempts} failed:`, error);
        
        // If this was the last attempt, rethrow the error
        if (attempts >= MAX_RETRIES) {
          console.error('Max retry attempts reached for payment creation');
          throw new Error(`Failed to create payment after ${MAX_RETRIES} attempts: ${lastError.message}`);
        }
        
        // Wait before retrying (exponential backoff)
        const delayMs = Math.pow(2, attempts) * 1000;
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
    }

    if (!payment?.id) {
      throw new Error('Failed to create payment after multiple attempts');
    }

// Create payment items and update ticket counts in a transaction
    await prisma.$transaction(async (tx) => {
      // Create payment items using raw query to avoid TypeScript errors
      for (const ticket of tickets) {
        if (!ticket.ticketTypeId || !ticket.quantity || !ticket.price) {
          throw new Error('Invalid ticket data');
        }
        await tx.$executeRaw`
          INSERT INTO "PaymentItem" 
          (id, "paymentId", "ticketTypeId", quantity, "unitPrice", "totalPrice", "createdAt", "updatedAt")
          VALUES (
            ${crypto.randomUUID()}, 
            ${payment.id}, 
            ${ticket.ticketTypeId}, 
            ${ticket.quantity}, 
            ${ticket.price}, 
            ${ticket.price * ticket.quantity},
            NOW(),
            NOW()
          )
        `;

        // Update ticket type sold count
        await tx.ticketType.update({
          where: { id: ticket.ticketTypeId },
          data: { 
            soldCount: { 
              increment: ticket.quantity 
            } 
          }
        });
      }
    });


    // Fetch the payment with its items for the response using raw query
    const [paymentWithItems] = await prisma.$queryRaw<PaymentWithItems[]>`
      SELECT 
        p.*, 
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', pi.id,
                'ticketTypeId', pi."ticketTypeId",
                'quantity', pi.quantity,
                'unitPrice', pi."unitPrice"::text::numeric,
                'totalPrice', pi."totalPrice"::text::numeric,
                'ticketType', json_build_object(
                  'id', tt.id,
                  'name', tt.name,
                  'description', tt.description,
                  'price', tt.price::text::numeric
                )
              )
            )
            FROM "PaymentItem" pi
            LEFT JOIN "TicketType" tt ON pi."ticketTypeId" = tt.id
            WHERE pi."paymentId" = p.id
          ),
          '[]'::json
        ) as "paymentItems"
      FROM "Payment" p
      WHERE p.id = ${payment.id}
      GROUP BY p.id
    `;

    if (!paymentWithItems) {
      throw new Error('Failed to fetch payment details');
    }

    // Ensure paymentItems is always an array and handle potential null values
    const formattedPayment: PaymentWithItems = {
      ...paymentWithItems,
      paymentItems: (Array.isArray(paymentWithItems?.paymentItems) 
        ? paymentWithItems.paymentItems 
        : []).map(item => ({
          ...item,
          ticketType: item.ticketType || {
            id: '',
            name: 'Unknown',
            description: null,
            price: 0
          }
        }))
    };
    // Add payment ID and other parameters to the Razorpay payment link
    const paymentUrl = new URL(paymentLink);
    const params = new URLSearchParams();
    
    // Required parameters
    params.append('payment_id', payment.id);
    params.append('event_id', eventId);
    params.append('user_id', userId);
    params.append('amount', (amount * 100).toString()); // Convert to paise
    params.append('currency', 'INR');
    
    // Add user profile information if available
    if (userProfile) {
      if (userProfile.name) params.append('prefill[name]', userProfile.name);
      if (userProfile.email) params.append('prefill[email]', userProfile.email);
      if (userProfile.phone) params.append('prefill[contact]', userProfile.phone);
    }
    
    // Add callback URLs
    const baseUrl = process.env.NEXTAUTH_URL || 'https://yourdomain.com';
    params.append('callback_url', `${baseUrl}/api/payments/webhook`);
    params.append('redirect', 'true');
    
    // Append all parameters to the URL
    paymentUrl.search = params.toString();

    return NextResponse.json({
      success: true,
      data: {
        paymentUrl: paymentUrl.toString(),
        paymentId: payment.id,
        payment: formattedPayment
      }
    });
  } catch (error) {
    console.error("Error in payment creation:", error);
    
    // Log detailed error information for debugging
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred";
    const errorStack = error instanceof Error ? error.stack : undefined;
    
    // Log to error tracking service if available
    if (process.env.NODE_ENV === 'production') {
      // TODO: Integrate with your error tracking service (e.g., Sentry, LogRocket)
      // trackError(error);
    }
    
    // Prepare error response
    const errorResponse: Record<string, any> = {
      success: false,
      error: "Payment processing failed",
      // Only include detailed error information in development
      ...(process.env.NODE_ENV === 'development' && {
        details: errorMessage,
        stack: errorStack,
        timestamp: new Date().toISOString()
      })
    };
    
    return NextResponse.json(errorResponse, { status: 500 });
  }
}

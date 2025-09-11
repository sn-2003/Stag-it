import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { PaymentStatus } from "@prisma/client"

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

    // Parse request body
    const body = await request.json();
    const { eventId, userId, tickets, userProfile } = body;

    if (!eventId || !userId || !tickets?.length) {
      return NextResponse.json(
        { success: false, error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Get event details
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        club: {
          select: {
            id: true,
            name: true,
          },
        },
        ticketTypes: {
          where: {
            id: { in: tickets.map((t: any) => t.ticketTypeId) },
          },
        },
      },
    });

    if (!event) {
      return NextResponse.json(
        { success: false, error: "Event not found" },
        { status: 404 }
      );
    }

    // Calculate total amount
    const totalAmount = tickets.reduce((sum: number, ticket: any) => {
      const ticketType = event.ticketTypes.find(tt => tt.id === ticket.ticketTypeId);
      return sum + (ticketType?.price.toNumber() || 0) * (ticket.quantity || 1);
    }, 0);

    // Start a transaction
    const result = await prisma.$transaction(async (prisma) => {
      // Create payment record
      const payment = await prisma.payment.create({
        data: {
          userId,
          eventId,
          amount: totalAmount,
          currency: "INR",
          paymentMethod: "WHATSAPP",
          paymentStatus: PaymentStatus.PENDING,
          paymentItems: {
            create: tickets.map((ticket: any) => {
              const ticketType = event.ticketTypes.find(tt => tt.id === ticket.ticketTypeId);
              return {
                ticketTypeId: ticket.ticketTypeId,
                quantity: ticket.quantity || 1,
                unitPrice: ticketType?.price || 0,
                totalPrice: (ticketType?.price.toNumber() || 0) * (ticket.quantity || 1),
              };
            }),
          },
        },
        include: {
          paymentItems: true,
        },
      });

      return payment;
    });

    return NextResponse.json({
      success: true,
      paymentId: result.id,
    });

  } catch (error: any) {
    console.error("Error creating WhatsApp payment:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

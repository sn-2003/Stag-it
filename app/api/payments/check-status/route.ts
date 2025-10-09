import { NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const eventId = searchParams.get("eventId")
    const userId = searchParams.get("userId")
    const paymentId = searchParams.get("paymentId")
    const orderId = searchParams.get("orderId")

    if (!eventId && !paymentId && !orderId) {
      return NextResponse.json(
        { error: "Either eventId, paymentId, or orderId is required" },
        { status: 400 }
      )
    }

    // Get the latest payment for this user and event with related data
    const payment = await prisma.payment.findFirst({
      where: {
        id: paymentId || undefined,
        userId: userId || undefined,
        eventId: eventId || undefined,
        phonepeMerchantOrderId: orderId || undefined,
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        event: {
          select: {
            id: true,
            title: true,
            club: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        paymentItems: {
          include: {
            ticketType: {
              select: {
                id: true,
                name: true,
                price: true,
              },
            },
          },
          take: 1, // Get just the first ticket type for simplicity
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        tickets: {
          take: 1, // Get just the first ticket for user details
          include: {
            ticketType: {
              select: {
                id: true,
                name: true,
                price: true,
              },
            },
          },
        },
      },
    })

    if (!payment) {
      return NextResponse.json(
        { status: "not_found", message: "No payment found" },
        { status: 404 }
      )
    }

    // Get the first ticket type from either payment items or tickets
    const ticketType = payment.paymentItems[0]?.ticketType || 
                     payment.tickets[0]?.ticketType || 
                     { id: '', name: 'Unknown', price: 0 };

    // Get the first ticket ID if available
    const ticket = payment.tickets[0];

    // Return the current payment status with formatted data
    return NextResponse.json({
      status: payment.paymentStatus.toLowerCase(),
      payment: {
        id: payment.id,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.paymentStatus,
        paymentMethod: payment.paymentMethod,
        createdAt: payment.createdAt,
        updatedAt: payment.updatedAt,
        completedAt: payment.completedAt,
        failedAt: payment.failedAt,
        refundedAt: payment.refundedAt,
        event: payment.event,
        ticketType: {
          id: ticketType.id,
          name: ticketType.name,
          price: ticketType.price,
        },
        ticket: ticket ? {
          id: ticket.id,
          ticketNumber: ticket.ticketNumber,
        } : null,
        user: {
          id: payment.user.id,
          name: payment.user.name,
          email: payment.user.email,
        },
      },
    })
  } catch (error) {
    console.error("Error checking payment status:", error)
    return NextResponse.json(
      { 
        status: "error", 
        message: "Failed to check payment status",
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

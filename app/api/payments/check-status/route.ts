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

    if (!eventId && !paymentId) {
      return NextResponse.json(
        { error: "Either eventId or paymentId is required" },
        { status: 400 }
      )
    }

    // Get the latest payment for this user and event
    const payment = await prisma.payment.findFirst({
      where: {
        id: paymentId || undefined,
        userId: userId || undefined,
        eventId: eventId || undefined,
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
        ticketType: {
          select: {
            id: true,
            name: true,
            price: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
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

    // Return the current payment status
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
        ticketType: payment.ticketType,
        user: payment.user,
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

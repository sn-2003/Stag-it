import { NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

// Validate the payment link URL
const paymentLinkSchema = z.string().url().startsWith('https://rzp.io/i/')

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { 
      amount, 
      eventId, 
      userId, 
      ticketTypeId, 
      quantity = 1, 
      userProfile 
    } = await request.json()

    // Get event and club details
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        club: {
          select: {
            id: true,
            name: true,
            razorpay_payment_link: true,
            is_payment_enabled: true,
          },
        },
        ticketTypes: {
          where: { id: ticketTypeId },
          select: { id: true, name: true, price: true },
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
    if (!event.club.is_payment_enabled || !event.club.razorpay_payment_link) {
      return NextResponse.json(
        { error: "Payments are not enabled for this club" },
        { status: 400 }
      )
    }

    // Validate the payment link format
    try {
      paymentLinkSchema.parse(event.club.razorpay_payment_link)
    } catch (error) {
      return NextResponse.json(
        { error: "Invalid payment link format" },
        { status: 400 }
      )
    }

    // Create a payment record
    const payment = await prisma.payment.create({
      data: {
        userId,
        eventId,
        ticketTypeId: ticketTypeId || undefined,
        amount: amount,
        currency: "INR",
        paymentMethod: 'razorpay_link',
        paymentStatus: "PENDING"
      },
    })

    // Add payment ID to the Razorpay payment link
    const paymentUrl = new URL(event.club.razorpay_payment_link)
    paymentUrl.searchParams.append("payment_id", payment.id)
    paymentUrl.searchParams.append("event_id", eventId)
    paymentUrl.searchParams.append("user_id", userId)

    return NextResponse.json({
      paymentUrl: paymentUrl.toString(),
      paymentId: payment.id,
    })
  } catch (error) {
    console.error("Error creating payment link:", error)
    return NextResponse.json(
      { error: "Failed to create payment link" },
      { status: 500 }
    )
  }
}

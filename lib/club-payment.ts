import { prisma } from "./prisma"

export interface PaymentLinkOptions {
  amount: number
  eventId: string
  userId: string
  ticketTypeId?: string
  quantity?: number
  userProfile: {
    name: string
    email: string
    phone?: string
  }
}

/**
 * Creates a payment link for the specified club
 */
export const createPaymentLink = async (clubId: string, options: PaymentLinkOptions) => {
  const { amount, eventId, userId, ticketTypeId, quantity = 1, userProfile } = options

  // Get the club's payment integration details
  const club = await prisma.club.findUnique({
    where: { id: clubId },
    select: {
      razorpay_payment_link: true,
      is_payment_enabled: true,
      name: true
    }
  })

  if (!club) {
    throw new Error("Club not found")
  }

  if (!club.is_payment_enabled) {
    throw new Error("Payments are not enabled for this club")
  }

  if (!club.razorpay_payment_link) {
    throw new Error("This club has not set up payment processing")
  }

  // Create a payment record first
  const payment = await prisma.payment.create({
    data: {
      userId,
      eventId,
      ticketTypeId: ticketTypeId || undefined,
      amount,
      currency: "INR",
      paymentMethod: "razorpay_link",
      paymentStatus: "PENDING"
    }
  })

  // Add payment ID to the Razorpay payment link
  const paymentUrl = new URL(club.razorpay_payment_link)
  paymentUrl.searchParams.append("payment_id", payment.id)
  paymentUrl.searchParams.append("event_id", eventId)
  paymentUrl.searchParams.append("user_id", userId)

  return {
    paymentId: payment.id,
    paymentUrl: paymentUrl.toString()
  }
}

/**
 * Verifies a payment status
 */
export const verifyPayment = async (paymentId: string) => {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      event: {
        select: {
          club: {
            select: {
              id: true,
              name: true
            }
          }
        }
      }
    }
  })

  if (!payment) {
    throw new Error("Payment not found")
  }

  return {
    status: payment.paymentStatus,
    paymentId: payment.id,
    amount: payment.amount,
    currency: payment.currency,
    eventId: payment.eventId,
    clubId: payment.event?.club?.id,
    clubName: payment.event?.club?.name,
    completedAt: payment.completedAt
  }
}

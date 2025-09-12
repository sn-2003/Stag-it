import { prisma } from "./prisma"
import { createPhonePeOrder } from "./phonepe"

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
      isPaymentEnabled: true,
      name: true
    }
  })

  if (!club) {
    throw new Error("Club not found")
  }

  if (!club.isPaymentEnabled) {
    throw new Error("Payments are not enabled for this club")
  }

  // Create a payment record first
  const payment = await prisma.payment.create({
    data: {
      userId,
      eventId,
      amount,
      currency: "INR",
      paymentMethod: "phonepe",
      paymentStatus: "PENDING",
      ...(ticketTypeId ? {
        paymentItems: {
          create: {
            ticketTypeId,
            quantity,
            unitPrice: amount / quantity, // Assuming amount is total for all tickets
            totalPrice: amount
          }
        }
      } : {})
    },
    include: {
      paymentItems: true
    }
  })

  // Create PhonePe order
  const phonePeOrder = await createPhonePeOrder({
    amount,
    merchantOrderId: payment.id,
    userId,
    eventId,
    userProfile
  })

  return {
    paymentId: payment.id,
    paymentUrl: phonePeOrder.instrumentResponse.redirectInfo.url,
    merchantId: phonePeOrder.merchantId,
    transactionId: phonePeOrder.transactionId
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

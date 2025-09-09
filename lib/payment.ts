// Payment utility functions for Razorpay payment links
export interface TicketItem {
  ticketTypeId: string
  quantity: number
  price: number
}

export interface PaymentLinkOptions {
  eventId: string
  userId: string
  tickets: TicketItem[]
  userProfile: {
    name: string
    email: string
    phone: string
  }
}

export const getPaymentLink = async (options: PaymentLinkOptions) => {
  const { eventId, userId, tickets, userProfile } = options
  const amount = tickets.reduce((sum, ticket) => sum + (ticket.price * ticket.quantity), 0)
  
  const response = await fetch("/api/payments/create-payment-link", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amount * 100, // Convert to paise
      eventId,
      userId,
      tickets,
      userProfile
    }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || "Failed to create payment link")
  }

  return response.json()
}

export const verifyPayment = async (paymentId: string) => {
  const response = await fetch(`/api/payments/verify/${paymentId}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  })

  if (!response.ok) {
    throw new Error("Payment verification failed")
  }

  return response.json()
}

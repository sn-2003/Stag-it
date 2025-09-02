// Payment utility functions for Razorpay payment links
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

export const getPaymentLink = async (options: PaymentLinkOptions) => {
  const { amount, eventId, userId, ticketTypeId, quantity, userProfile } = options
  
  const response = await fetch("/api/payments/create-payment-link", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amount * 100, // Convert to paise
      eventId,
      userId,
      ticketTypeId,
      quantity,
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

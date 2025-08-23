// Payment utility functions for Razorpay integration
export interface PaymentOptions {
  amount: number
  currency: string
  orderId: string
  name: string
  description: string
  prefill: {
    name: string
    email: string
    contact: string
  }
  theme: {
    color: string
  }
}

export interface PaymentResult {
  razorpay_payment_id: string
  razorpay_order_id: string
  razorpay_signature: string
}

declare global {
  interface Window {
    Razorpay: any
  }
}

export const loadRazorpayScript = (): Promise<boolean> => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true)
      return
    }

    const script = document.createElement("script")
    script.src = "https://checkout.razorpay.com/v1/checkout.js"
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

export const createRazorpayOrder = async (amount: number, eventId: string, userId: string, ticketTypeId?: string, quantity?: number) => {
  const response = await fetch("/api/payments/create-order", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amount * 100, // Convert to paise
      currency: "INR",
      eventId,
      userId,
      ticketTypeId,
      quantity,
    }),
  })

  if (!response.ok) {
    throw new Error("Failed to create payment order")
  }

  return response.json()
}

export const verifyPayment = async (paymentData: PaymentResult, orderId: string) => {
  const response = await fetch("/api/payments/verify", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ...paymentData,
      orderId,
    }),
  })

  if (!response.ok) {
    throw new Error("Payment verification failed")
  }

  return response.json()
}

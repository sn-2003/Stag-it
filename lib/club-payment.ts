import { prisma } from "./prisma"

export interface ClubPaymentOptions {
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

export const createClubRazorpayOrder = async ({
  clubId,
  amount,
  eventId,
  userId,
  ticketTypeId,
  quantity = 1
}: {
  clubId: string
  amount: number
  eventId: string
  userId: string
  ticketTypeId: string
  quantity?: number
}) => {
  // Get the club's payment integration details
  const club = await prisma.club.findUnique({
    where: { id: clubId },
    select: {
      razorpay_key_id: true,
      razorpay_key_secret: true,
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

  if (!club.razorpay_key_id || !club.razorpay_key_secret) {
    throw new Error("This club has not set up payment processing")
  }

  // Create order using the club's Razorpay credentials
  const response = await fetch(`/api/payments/create-order`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Club-Id": clubId,
      "X-Razorpay-Key-Id": club.razorpay_key_id,
      "X-Razorpay-Key-Secret": club.razorpay_key_secret
    },
    body: JSON.stringify({
      amount,
      eventId,
      userId,
      ticketTypeId,
      quantity
    })
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || "Failed to create order")
  }

  return response.json()
}

export const verifyClubPayment = async (paymentData: any, orderId: string, clubId: string) => {
  const club = await prisma.club.findUnique({
    where: { id: clubId },
    select: {
      razorpay_key_id: true,
      razorpay_key_secret: true,
      razorpay_webhook_secret: true,
      is_payment_enabled: true
    }
  })

  if (!club || !club.is_payment_enabled || !club.razorpay_key_id || !club.razorpay_key_secret) {
    throw new Error("Invalid payment configuration")
  }

  const response = await fetch(`/api/payments/verify`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Club-Id": clubId,
      "X-Razorpay-Key-Id": club.razorpay_key_id,
      "X-Razorpay-Key-Secret": club.razorpay_key_secret
    },
    body: JSON.stringify({
      ...paymentData,
      orderId
    })
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || "Payment verification failed")
  }

  return response.json()
}

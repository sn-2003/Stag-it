import { prisma } from '@/lib/prisma'
import { PaymentStatus } from '@prisma/client'

interface RetryPaymentParams {
  orderId: string
  userId: string
  ticketTypeId: string
  quantity?: number
}

// Using a type for the raw query result since we need to handle the raw database fields
interface RawPayment {
  id: string
  user_id: string
  event_id: string | null
  ticket_type_id: string | null
  amount: number
  currency: string
  payment_method: string
  payment_status: string
  phonepe_merchant_order_id: string | null
  phonepe_transaction_id: string | null
  phonepe_signature: string | null
  transaction_fee: number
  net_amount: number | null
  retry_attempts: number | null
  last_retry_attempt: Date | null
  failed_at: Date | null
  error_code: string | null
  error_description: string | null
  completed_at: Date | null
  refunded_at: Date | null
  created_at: Date
  updated_at: Date
  quantity?: number
  ticketType?: {
    id: string
    name: string
    price: number
  }
  event?: {
    id: string
    name: string
    clubId: string
    ticketTypes: Array<{ id: string; price: number }>
  }
}

export async function retryPayment({
  orderId,
  userId,
  ticketTypeId,
  quantity = 1
}: RetryPaymentParams) {
  try {
    // Get the failed payment using raw query to handle custom fields
    const [payment] = await prisma.$queryRaw<RawPayment[]>`
      SELECT p.*, 
             jsonb_build_object(
               'id', e.id,
               'name', e.name,
               'clubId', e.club_id,
               'ticketTypes', COALESCE((
                 SELECT jsonb_agg(jsonb_build_object('id', tt.id, 'price', tt.price))
                 FROM ticket_types tt
                 WHERE tt.event_id = e.id
               ), '[]'::jsonb)
             ) as event,
             jsonb_build_object(
               'id', tt.id,
               'name', tt.name,
               'price', tt.price
             ) as "ticketType"
      FROM payments p
      LEFT JOIN events e ON p.event_id = e.id
      LEFT JOIN ticket_types tt ON p.ticket_type_id = tt.id
      WHERE p.phonepe_merchant_order_id = ${orderId}
        AND p.user_id = ${userId}
        AND p.payment_status = 'FAILED'
        AND (p.retry_attempts IS NULL OR p.retry_attempts < 3)
      LIMIT 1
    `

    if (!payment) {
      return {
        success: false,
        error: 'PAYMENT_NOT_RETRYABLE',
        message: 'This payment cannot be retried'
      }
    }

    // Check if enough time has passed since last attempt
    const now = new Date()
    const lastAttempt = payment.last_retry_attempt || payment.failed_at
    const minRetryTime = lastAttempt ? new Date(lastAttempt.getTime() + 15 * 60 * 1000) : now
    
    if (now < minRetryTime) {
      const minutesLeft = Math.ceil((minRetryTime.getTime() - now.getTime()) / (60 * 1000))
      return {
        success: false,
        error: 'RETRY_TOO_SOON',
        message: `Please wait ${minutesLeft} minutes before retrying`,
        retryAfter: minRetryTime
      }
    }

    if (!payment) {
      throw new Error('Payment not found or not eligible for retry')
    }

    // Create a new payment intent with PhonePe
    const response = await fetch('/api/payments/phonepe-create-order', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        eventId: payment.event_id,
        ticketTypeId: ticketTypeId || payment.ticket_type_id || '',
        quantity: quantity || payment.quantity || 1,
        isRetry: true,
        originalOrderId: orderId
      })
    })

    if (!response.ok) {
      const error = await response.json()
      return {
        success: false,
        error: error.error || 'PAYMENT_RETRY_FAILED',
        message: error.message || 'Failed to retry payment'
      }
    }

    const data = await response.json()
    
    // Update retry attempt count and last retry time
    await prisma.$executeRaw`
      UPDATE payments 
      SET 
        retry_attempts = COALESCE(retry_attempts, 0) + 1,
        last_retry_attempt = NOW(),
        updated_at = NOW(),
        payment_status = 'PENDING'::"PaymentStatus"
      WHERE id = ${payment.id}
    `

    return {
      success: true,
      data,
      retryAttempt: (payment.retry_attempts || 0) + 1
    }
  } catch (error) {
    console.error('Error retrying payment:', error)
    return {
      success: false,
      error: 'INTERNAL_ERROR',
      message: error instanceof Error ? error.message : 'An unknown error occurred'
    }
  }
}

// Utility to check if a payment can be retried
export async function canRetryPayment(orderId: string, userId: string) {
  // Using raw query to bypass TypeScript type checking until Prisma client is regenerated
  const [payment] = await prisma.$queryRaw<Array<{
    id: string
    last_retry_attempt: Date | null
    failed_at: Date | null
    retry_attempts: number | null
    error_code: string | null
    error_description: string | null
    updated_at: Date
    payment_status: string
  }>>`
    SELECT 
      id, 
      last_retry_attempt, 
      failed_at, 
      retry_attempts, 
      error_code, 
      error_description, 
      updated_at, 
      payment_status
    FROM payments 
    WHERE 
      phonepe_merchant_order_id = ${orderId} 
      AND user_id = ${userId} 
      AND payment_status = 'FAILED'
      AND (retry_attempts IS NULL OR retry_attempts < 3)
    LIMIT 1
  `

  if (!payment) return { canRetry: false, reason: 'PAYMENT_NOT_RETRYABLE' }

  const now = new Date()
  const lastAttempt = payment.last_retry_attempt || payment.failed_at
  const minRetryTime = lastAttempt ? new Date(lastAttempt.getTime() + 15 * 60 * 1000) : now
  
  if (now < minRetryTime) {
    const minutesLeft = Math.ceil((minRetryTime.getTime() - now.getTime()) / (60 * 1000))
    return {
      canRetry: false,
      reason: 'RETRY_COOLDOWN',
      retryAfter: minRetryTime,
      minutesLeft,
      lastError: payment.error_description || payment.error_code || 'Payment failed'
    }
  }

  return {
    canRetry: true,
    retryAttempts: payment.retry_attempts || 0,
    lastError: payment.error_description || payment.error_code || 'Payment failed'
  }
}

import { prisma } from "@/lib/prisma"
import { sendNotificationToUser } from "@/lib/push"

export type NotificationType = 
  | "INFO" 
  | "SUCCESS" 
  | "WARNING" 
  | "ERROR" 
  | "EVENT_REMINDER" 
  | "MATCH_REQUEST" 
  | "MATCH_CONFIRMED" 
  | "PAYMENT_SUCCESS" 
  | "PAYMENT_FAILED"

export interface NotificationData {
  userId: string
  title: string
  message: string
  type?: NotificationType
  metadata?: any
}

/**
 * Create a notification for a user
 */
export async function createNotification(data: NotificationData) {
  try {
    const notification = await prisma.notification.create({
      data: {
        userId: data.userId,
        title: data.title,
        message: data.message,
        type: data.type || "INFO",
        metadata: data.metadata || null
      }
    })
    // Fire push notification asynchronously (best-effort). Do not fail DB write on push errors.
    try {
      ;(async () => {
        await sendNotificationToUser(notification.userId, notification.title, notification.message, notification.metadata || undefined)
      })()
    } catch (pushErr) {
      console.warn('Push send failed (non-fatal):', pushErr)
    }

    return notification
  } catch (error) {
    console.error("Error creating notification:", error)
    throw error
  }
}

/**
 * Create welcome notification for new user
 */
export async function createWelcomeNotification(userId: string, userName: string) {
  return createNotification({
    userId,
    title: "Welcome to Stag-it! 🎉",
    message: `Hi ${userName}! Welcome to Stag-it. Your account has been created successfully. Start exploring events and connect with like-minded people.`,
    type: "SUCCESS",
    metadata: {
      category: "welcome",
      action: "signup_complete"
    }
  })
}

/**
 * Create event creation notification for club owner
 */
export async function createEventCreatedNotification(
  userId: string, 
  eventName: string, 
  clubName: string,
  eventId: string
) {
  return createNotification({
    userId,
    title: "Event Created Successfully! 🎊",
    message: `Your event "${eventName}" at ${clubName} has been created successfully. Users can now discover and register for your event.`,
    type: "SUCCESS",
    metadata: {
      category: "event_management",
      action: "event_created",
      eventId
    }
  })
}

/**
 * Create event registration notification for user
 */
export async function createEventRegistrationNotification(
  userId: string,
  eventName: string,
  clubName: string,
  eventDate: string
) {
  return createNotification({
    userId,
    title: "Event Registration Confirmed! 🎫",
    message: `You have successfully registered for "${eventName}" at ${clubName} on ${eventDate}. Get ready for an amazing experience!`,
    type: "SUCCESS",
    metadata: {
      category: "event_registration",
      action: "registration_confirmed"
    }
  })
}

/**
 * Create match request notification
 */
export async function createMatchRequestNotification(
  userId: string,
  requesterName: string,
  eventName: string,
  requestId: string
) {
  return createNotification({
    userId,
    title: "New Match Request! 🤝",
    message: `${requesterName} wants to be your stag partner for "${eventName}". Check their profile and accept or decline the request.`,
    type: "MATCH_REQUEST",
    metadata: {
      category: "matchmaking",
      action: "match_request_received",
      requestId
    }
  })
}

/**
 * Create match confirmation notification
 */
export async function createMatchConfirmedNotification(
  userId: string,
  partnerName: string,
  eventName: string
) {
  return createNotification({
    userId,
    title: "Match Confirmed! 🎯",
    message: `Great news! ${partnerName} has accepted your match request for "${eventName}". You're now stag partners!`,
    type: "MATCH_CONFIRMED",
    metadata: {
      category: "matchmaking",
      action: "match_confirmed"
    }
  })
}

/**
 * Create payment success notification
 */
export async function createPaymentSuccessNotification(
  userId: string,
  eventName: string,
  amount: number,
  paymentId?: string
) {
  return createNotification({
    userId,
    title: "Payment Successful! 💳",
    message: `Your payment of ₹${amount} for "${eventName}" has been processed successfully. Your registration is confirmed.`,
    type: "PAYMENT_SUCCESS",
    metadata: {
      category: "payment",
      action: "payment_success",
      paymentId
    }
  })
}

/**
 * Create payment failed notification
 */
export async function createPaymentFailedNotification(
  userId: string,
  eventName: string,
  amount: number,
  reason?: string
) {
  return createNotification({
    userId,
    title: "Payment Failed ❌",
    message: `Your payment of ₹${amount} for "${eventName}" failed. ${reason ? `Reason: ${reason}` : 'Please try again or use a different payment method.'}`,
    type: "PAYMENT_FAILED",
    metadata: {
      category: "payment",
      action: "payment_failed"
    }
  })
}

/**
 * Create event reminder notification
 */
export async function createEventReminderNotification(
  userId: string,
  eventName: string,
  clubName: string,
  eventDate: string,
  hoursBefore: number = 24
) {
  return createNotification({
    userId,
    title: "Event Reminder! ⏰",
    message: `Reminder: "${eventName}" at ${clubName} is happening in ${hoursBefore} hours on ${eventDate}. Don't miss out!`,
    type: "EVENT_REMINDER",
    metadata: {
      category: "event_reminder",
      action: "event_reminder",
      hoursBefore
    }
  })
}

/**
 * Send event creation notification to all users
 */
export async function sendEventCreationNotificationToAllUsers(
  eventName: string,
  clubName: string,
  eventDate: string,
  eventId: string,
  clubLocation: string
) {
  try {
    // Get all users except the club owner (they already get a separate notification)
    const users = await prisma.user.findMany({
      where: {
        // Exclude club owners from general notifications
        isClubOwner: false
      },
      select: {
        id: true,
        name: true,
        email: true
      }
    })

    if (users.length === 0) {
      console.log("No users to notify about new event")
      return { success: true, notifiedCount: 0 }
    }

    // Create notifications for all users in bulk
    const notifications = users.map(user => ({
      userId: user.id,
      title: "New Event Alert! 🎉",
      message: `A new event "${eventName}" is happening at ${clubName} in ${clubLocation} on ${eventDate}. Check it out and register now!`,
      type: "INFO" as const,
      metadata: {
        category: "new_event",
        action: "event_created",
        eventId,
        clubName,
        eventName
      }
    }))

    // Use createMany for better performance with bulk operations
    const result = await prisma.notification.createMany({
      data: notifications,
      skipDuplicates: true
    })

    console.log(`Successfully sent event creation notifications to ${result.count} users`)
    return { success: true, notifiedCount: result.count }
  } catch (error) {
    console.error("Error sending event creation notifications to all users:", error)
    throw error
  }
}

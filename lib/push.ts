import { prisma } from './prisma'
import { ratelimit } from './ratelimit'

const EXPO_PUSH_ENDPOINT = 'https://exp.host/--/api/v2/push/send'

export async function sendExpoNotifications(messages: Array<any>) {
  if (!messages || messages.length === 0) return { success: true }

  // Chunking recommended by Expo (max 100 messages per request)
  const chunkSize = 100
  const chunks: Array<any[]> = []
  for (let i = 0; i < messages.length; i += chunkSize) {
    chunks.push(messages.slice(i, i + chunkSize))
  }

  const results: any[] = []

  for (const chunk of chunks) {
    try {
      const res = await fetch(EXPO_PUSH_ENDPOINT, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(chunk),
      })

      const json = await res.json()
      results.push(json)
    } catch (err) {
      console.error('Failed to send expo push chunk:', err)
      results.push({ error: err.message || String(err) })
    }
  }

  return { success: true, results }
}

export async function sendNotificationToUser(userId: string, title: string, message: string, metadata?: any) {
  // Apply per-user rate limiting for push sends (best-effort)
  try {
    const rl = await ratelimit.limit(`push:send:${userId}`)
    if (!rl || rl.success === false) {
      return { success: false, error: 'Rate limited' }
    }
  } catch (e) {
    console.warn('Rate limit check failed for push send (continuing):', e)
  }
  // Fetch tokens for the user
  const tokens = await prisma.pushToken.findMany({ where: { userId } })
  if (!tokens || tokens.length === 0) return { success: false, error: 'No push tokens for user' }

  const messages = tokens.map(t => ({
    to: t.token,
    title,
    body: message,
    data: metadata || {},
  }))

  return await sendExpoNotifications(messages)
}

export async function savePushToken(userId: string, token: string, platform?: string) {
  try {
    const existing = await prisma.pushToken.findUnique({ where: { token } })
    if (existing) {
      if (existing.userId !== userId) {
        // Re-assign token to this user
        await prisma.pushToken.update({ where: { token }, data: { userId, platform } })
      }
      return existing
    }

    const created = await prisma.pushToken.create({ data: { userId, token, platform: platform || 'expo' } })
    return created
  } catch (err) {
    console.error('Error saving push token:', err)
    throw err
  }
}

export async function removePushToken(token: string) {
  try {
    await prisma.pushToken.deleteMany({ where: { token } })
    return { success: true }
  } catch (err) {
    console.error('Error removing push token:', err)
    return { success: false, error: err.message }
  }
}

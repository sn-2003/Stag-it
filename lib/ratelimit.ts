import { Ratelimit } from "@upstash/ratelimit"
import { Redis } from "@upstash/redis"

// Mock ratelimiter for when Redis is not available
const mockRatelimit = {
  limit: async (identifier: string) => ({
    success: true,
    limit: 10,
    remaining: 9,
    reset: Date.now() + 60000,
  }),
}

// Only create the real ratelimit if we have the required environment variables
const ratelimitInstance = (() => {
  try {
    if (!process.env.KV_REST_API_URL || !process.env.KV_REST_API_TOKEN) {
      console.warn(
        "KV_REST_API_URL or KV_REST_API_TOKEN not set. Using mock ratelimiter."
      )
      return mockRatelimit
    }

    const redis = new Redis({
      url: process.env.KV_REST_API_URL,
      token: process.env.KV_REST_API_TOKEN,
    })

    return new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(3, "60 s"),
      analytics: true,
      prefix: "stag-it-waitlist",
    })
  } catch (error) {
    console.error("Failed to initialize Ratelimit:", error)
    return mockRatelimit
  }
})()

export const ratelimit = ratelimitInstance

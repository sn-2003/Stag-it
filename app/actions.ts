"use server"

import { createClient } from "@supabase/supabase-js"
import { z } from "zod"
import { headers } from "next/headers"

// Import ratelimit with error handling
let ratelimit: any = null
try {
  const { ratelimit: rl } = await import("@/lib/ratelimit")
  ratelimit = rl
} catch (error) {
  console.warn("Rate limiting not available:", error)
}

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

const emailSchema = z.object({
  email: z.string().email("Please enter a valid email address").toLowerCase(),
  source: z.string().optional().default("landing-page"),
  userAgent: z.string().optional(),
  referrer: z.string().optional(),
})

export async function joinWaitlist(emailOrFormData: string | FormData) {
  try {
    // Extract email and other data from either FormData or direct string
    let email: string;
    let source = "landing-page";
    let userAgent: string | undefined;
    let referrer: string | undefined;

    const headersList = headers();
    const ip = headersList.get("x-forwarded-for") || headersList.get("x-real-ip") || "unknown"

    if (emailOrFormData instanceof FormData) {
      // Handle FormData case (for backward compatibility)
      email = emailOrFormData.get("email") as string;
      source = (emailOrFormData.get("source") as string) || source;
      userAgent = headersList.get("user-agent") || undefined;
      referrer = headersList.get("referer") || undefined;
    } else {
      // Handle direct string case (new implementation)
      email = emailOrFormData;
      userAgent = headersList.get("user-agent") || undefined;
      referrer = headersList.get("referer") || undefined;
    }

    // Rate limiting (only if available)
    if (ratelimit) {
      try {
        const { success, limit, reset, remaining } = await ratelimit.limit(ip)
        
        if (!success) {
          return {
            success: false,
            error: "Too many requests. Please try again later.",
            rateLimitInfo: { limit, reset, remaining },
          }
        }
      } catch (rateLimitError) {
        console.error("Rate limit error:", rateLimitError)
        // Continue without rate limiting if there's an error
      }
    }

    // Validate input
    const rawData = {
      email,
      source,
      userAgent,
      referrer,
    };

    const validatedData = emailSchema.parse(rawData);

    // Check if email already exists
    const { data: existingUser, error: checkError } = await supabase
      .from("waitlist")
      .select("id, email, created_at")
      .eq("email", validatedData.email)
      .single()

    if (checkError && checkError.code !== "PGRST116") {
      console.error("Database check error:", checkError)
      return {
        success: false,
        error: "Something went wrong. Please try again.",
      }
    }

    if (existingUser) {
      return {
        success: false,
        error: "You're already on the waitlist! We'll be in touch soon.",
        isAlreadyRegistered: true,
      }
    }

    // Add to waitlist
    const { data, error } = await supabase
      .from("waitlist")
      .insert([
        {
          email: validatedData.email,
          source: validatedData.source,
          user_agent: validatedData.userAgent,
          referrer: validatedData.referrer,
          ip_address: ip,
          created_at: new Date().toISOString(),
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Database insert error:", error)
      return {
        success: false,
        error: "Failed to join waitlist. Please try again.",
      }
    }

    // Get updated count
    const { count } = await supabase
      .from("waitlist")
      .select("*", { count: "exact", head: true })

    return {
      success: true,
      message: "Welcome to the Stag-It waitlist!",
      data: {
        id: data.id,
        email: data.email,
        position: count,
      },
    }
  } catch (error) {
    console.error("Error in joinWaitlist:", error)
    return {
      success: false,
      error: "An unexpected error occurred. Please try again later.",
    }
  }
}

async function getWaitlistPosition(userId: string): Promise<number> {
  try {
    const { count } = await supabase
      .from("waitlist")
      .select("*", { count: "exact", head: true })
      .lte("created_at", new Date().toISOString())

    return (count || 0) + 1
  } catch (error) {
    console.error("Error getting waitlist position:", error)
    return 0
  }
}

async function sendWelcomeEmail(email: string) {
  // Implement email sending logic here
  // You can use services like Resend, SendGrid, or Mailgun
  console.log(`Sending welcome email to: ${email}`)

  // Example with Resend (if RESEND_API_KEY is available):
  if (process.env.RESEND_API_KEY) {
    try {
      // const { Resend } = await import('resend')
      // const resend = new Resend(process.env.RESEND_API_KEY)
      // await resend.emails.send({
      //   from: 'Stag-It <hello@stag-it.com>',
      //   to: email,
      //   subject: 'Welcome to Stag-It! ',
      //   html: `
      //     <h1>Welcome to Stag-It!</h1>
      //     <p>Thanks for joining our waitlist. We'll notify you as soon as we launch!</p>
      //   `
      // })
      console.log("Email service configured but not implemented yet")
    } catch (error) {
      console.error("Email sending failed:", error)
    }
  }
}

async function trackWaitlistSignup(email: string, source: string) {
  // Implement analytics tracking here
  // You can use services like Mixpanel, PostHog, or Google Analytics
  console.log(`Tracking signup: ${email} from ${source}`)
}

export async function getWaitlistStats() {
  try {
    const { count } = await supabase.from("waitlist").select("*", { count: "exact", head: true })

    const { data: recentSignups } = await supabase
      .from("waitlist")
      .select("created_at")
      .gte("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())

    return {
      success: true,
      total: count || 0,
      recent: recentSignups?.length || 0,
    }
  } catch (error) {
    console.error("Error getting waitlist stats:", error)
    return {
      success: false,
      total: 0,
      recent: 0,
      error: "Failed to get waitlist stats"
    }
  }
}

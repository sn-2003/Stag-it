import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import EventsListing from "@/components/events/events-listing"

export default async function EventsPage({
  searchParams,
}: {
  searchParams: { category?: string; search?: string; location?: string }
}) {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Build query based on search params
  let query = supabase
    .from("events")
    .select(`
      *,
      clubs (
        id,
        name,
        logo_url,
        location,
        music_genres,
        is_verified
      )
    `)
    .eq("is_active", true)
    .gte("event_date", new Date().toISOString().split("T")[0])

  // Apply filters
  if (searchParams.search) {
    query = query.or(`title.ilike.%${searchParams.search}%,description.ilike.%${searchParams.search}%`)
  }

  if (searchParams.category && searchParams.category !== "all") {
    query = query.eq("event_type", searchParams.category)
  }

  const { data: events } = await query.order("event_date", { ascending: true })

  // Get user preferences for personalized recommendations
  const { data: preferences } = await supabase.from("user_preferences").select("*").eq("user_id", user.id).single()

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Background effects */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-black to-pink-900/20" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl animate-pulse" />
      </div>

      <div className="relative z-10">
        <EventsListing events={events || []} preferences={preferences} searchParams={searchParams} />
      </div>
    </div>
  )
}

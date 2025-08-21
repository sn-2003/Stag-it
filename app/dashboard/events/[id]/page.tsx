import { createClient } from "@/lib/supabase/server"
import { redirect, notFound } from "next/navigation"
import EventDetails from "@/components/events/event-details"

export default async function EventDetailsPage({ params }: { params: { id: string } }) {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Get event details with club information
  const { data: event } = await supabase
    .from("events")
    .select(`
      *,
      clubs (
        id,
        name,
        description,
        location,
        address,
        phone,
        email,
        website_url,
        instagram_handle,
        logo_url,
        cover_image_url,
        menu_pdf_url,
        music_genres,
        dress_code,
        age_restriction,
        capacity,
        is_verified
      )
    `)
    .eq("id", params.id)
    .single()

  if (!event) {
    notFound()
  }

  // Check if user already has a ticket for this event
  const { data: existingTicket } = await supabase
    .from("tickets")
    .select("*")
    .eq("user_id", user.id)
    .eq("event_id", event.id)
    .single()

  // Get user profile for registration form
  const { data: profile } = await supabase.from("users").select("*").eq("id", user.id).single()

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Background effects */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-black to-pink-900/20" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl animate-pulse" />
      </div>

      <div className="relative z-10">
        <EventDetails event={event} existingTicket={existingTicket} userProfile={profile} />
      </div>
    </div>
  )
}

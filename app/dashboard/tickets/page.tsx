import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import TicketsView from "@/components/dashboard/tickets-view"

export default async function TicketsPage() {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Get user tickets with event and club details
  const { data: tickets } = await supabase
    .from("tickets")
    .select(`
      *,
      events (
        id,
        title,
        event_date,
        start_time,
        image_url,
        clubs (
          id,
          name,
          location,
          logo_url
        )
      )
    `)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Background effects */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-black to-pink-900/20" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl animate-pulse" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <TicketsView tickets={tickets || []} />
      </div>
    </div>
  )
}

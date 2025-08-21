import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import DashboardHome from "@/components/dashboard/dashboard-home"

export default async function DashboardPage() {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Get user profile
  const { data: profile } = await supabase.from("users").select("*").eq("id", user.id).single()

  // Get upcoming events
  const { data: events } = await supabase
    .from("events")
    .select(`
      *,
      clubs (
        id,
        name,
        logo_url,
        location
      )
    `)
    .eq("is_active", true)
    .gte("event_date", new Date().toISOString().split("T")[0])
    .order("event_date", { ascending: true })
    .limit(6)

  // Get verified clubs
  const { data: clubs } = await supabase.from("clubs").select("*").eq("verification_status", "approved").limit(8)

  return <DashboardHome user={user} profile={profile} events={events || []} clubs={clubs || []} />
}

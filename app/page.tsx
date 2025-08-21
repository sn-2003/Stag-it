import { createServerClient } from "@/lib/supabase/server"
import DashboardHome from "@/components/dashboard/dashboard-home"

export default async function HomePage() {
  const supabase = createServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  let profile = null
  if (user) {
    const { data } = await supabase.from("users").select("*").eq("id", user.id).single()
    profile = data
  }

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
    .eq("status", "published")
    .gte("event_date", new Date().toISOString().split("T")[0])
    .order("event_date", { ascending: true })
    .limit(6)

  const { data: clubs } = await supabase
    .from("clubs")
    .select("*")
    .eq("is_verified", true)
    .order("created_at", { ascending: false })
    .limit(8)

  return <DashboardHome user={user} profile={profile} events={events || []} clubs={clubs || []} />
}

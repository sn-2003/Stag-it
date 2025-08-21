import { redirect } from "next/navigation"
import { createServerClient } from "@/lib/supabase/server"
import { ClubDashboard } from "@/components/club/club-dashboard"

export default async function ClubPage() {
  const supabase = createServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Check if user has a club profile
  const { data: club } = await supabase.from("clubs").select("*").eq("owner_id", user.id).single()

  if (!club) {
    redirect("/club/register")
  }

  return <ClubDashboard club={club} />
}

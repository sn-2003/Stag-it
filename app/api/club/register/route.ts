import { createClient } from "@supabase/supabase-js"
import { type NextRequest, NextResponse } from "next/server"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, clubData } = body

    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // This bypasses email confirmation
    })

    if (authError) {
      console.error("Auth error:", authError)
      return NextResponse.json({ error: authError.message }, { status: 400 })
    }

    if (!authData.user) {
      return NextResponse.json({ error: "Failed to create user" }, { status: 400 })
    }

    const { data: clubRecord, error: clubError } = await supabaseAdmin
      .from("clubs")
      .insert({
        ...clubData,
        owner_id: authData.user.id,
        verification_status: "pending",
      })
      .select()
      .single()

    if (clubError) {
      console.error("Club creation error:", clubError)
      return NextResponse.json({ error: clubError.message }, { status: 400 })
    }

    return NextResponse.json({
      success: true,
      user: authData.user,
      club: clubRecord,
    })
  } catch (error) {
    console.error("Registration error:", error)
    return NextResponse.json({ error: "Registration failed" }, { status: 500 })
  }
}

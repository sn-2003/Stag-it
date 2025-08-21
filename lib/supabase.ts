import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Database = {
  public: {
    Tables: {
      waitlist: {
        Row: {
          id: string
          email: string
          source: string
          user_agent: string | null
          referrer: string | null
          ip_address: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          email: string
          source?: string
          user_agent?: string | null
          referrer?: string | null
          ip_address: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          source?: string
          user_agent?: string | null
          referrer?: string | null
          ip_address?: string
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}

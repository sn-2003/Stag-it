"use client"

import { useActionState } from "react"
import { useFormStatus } from "react-dom"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Loader2, LogIn } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { signIn } from "@/lib/auth-actions"
import Image from "next/image"
import { createClient } from "@/lib/supabase/client"

function SubmitButton() {
  const { pending } = useFormStatus()

  return (
    <Button
      type="submit"
      disabled={pending}
      className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white py-6 text-lg font-medium rounded-full h-[60px] transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-pink-500/50"
    >
      {pending ? (
        <>
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          Signing in...
        </>
      ) : (
        <>
          <LogIn className="mr-2 h-5 w-5" />
          Sign In
        </>
      )}
    </Button>
  )
}

interface LoginFormProps {
  isClubLogin?: boolean
}

export default function LoginForm({ isClubLogin = false }: LoginFormProps) {
  const router = useRouter()
  const [state, formAction] = useActionState(signIn, null)
  const supabase = createClient()

  useEffect(() => {
    if (state?.success) {
      const checkUserTypeAndRedirect = async () => {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (user) {
          // Check if user has a club
          const { data: club } = await supabase.from("clubs").select("id").eq("owner_id", user.id).single()

          if (club && isClubLogin) {
            router.push("/club")
          } else if (club && !isClubLogin) {
            router.push("/club")
          } else {
            router.push("/")
          }
        }
      }
      checkUserTypeAndRedirect()
    }
  }, [state, router, isClubLogin, supabase])

  return (
    <div className="w-full max-w-md space-y-8">
      {/* Logo */}
      <div className="text-center">
        <div className="relative group mb-6">
          <div className="absolute inset-0 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full blur-xl opacity-30 group-hover:opacity-50 transition-opacity duration-300" />
          <Image
            src="/stag-it-logo-transparent.png"
            alt="Stag-It Logo"
            width={200}
            height={120}
            className="mx-auto hover:scale-110 transition-all duration-500 relative z-10 drop-shadow-2xl"
            priority
          />
        </div>
        <h1 className="text-4xl font-semibold tracking-tight text-white mb-2">Welcome back</h1>
        <p className="text-lg text-gray-400">
          {isClubLogin ? "Sign in to your club account" : "Sign in to your account"}
        </p>
      </div>

      <form action={formAction} className="space-y-6">
        {state?.error && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-lg animate-bounce-in">
            {state.error}
          </div>
        )}

        <div className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="email" className="block text-sm font-medium text-gray-300">
              Email
            </label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="you@example.com"
              required
              className="bg-white/10 border-purple-500/50 text-white placeholder:text-gray-400 h-12 rounded-lg backdrop-blur-sm focus:border-pink-400 focus:ring-2 focus:ring-pink-400/20 transition-all duration-300 hover:bg-white/15"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="password" className="block text-sm font-medium text-gray-300">
              Password
            </label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              className="bg-white/10 border-purple-500/50 text-white h-12 rounded-lg backdrop-blur-sm focus:border-pink-400 focus:ring-2 focus:ring-pink-400/20 transition-all duration-300 hover:bg-white/15"
            />
          </div>
        </div>

        <SubmitButton />

        <div className="text-center text-gray-400">
          {isClubLogin ? (
            <>
              Don't have a club account?{" "}
              <Link
                href="/club/register"
                className="text-pink-400 hover:text-pink-300 hover:underline transition-colors duration-300"
              >
                Register your club
              </Link>
            </>
          ) : (
            <>
              Don't have an account?{" "}
              <Link
                href="/auth/signup"
                className="text-pink-400 hover:text-pink-300 hover:underline transition-colors duration-300"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </form>
    </div>
  )
}

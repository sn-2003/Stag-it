import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { LoginForm } from "@/components/auth/login-form"

export default async function LoginPage() {
  // Check if user is already logged in
  const session = await getServerSession(authOptions)

  // If user is logged in, redirect to dashboard
  if (session) {
    redirect("/dashboard")
  }

  return (
    <div className="min-h-screen bg-black text-white overflow-hidden relative">
      {/* Background effects matching landing page */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/30 via-black to-pink-900/30" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/20 rounded-full blur-3xl animate-pulse" />
      </div>

      <div className="flex min-h-screen items-center justify-center px-4 py-12 sm:px-6 lg:px-8 relative z-10">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-transparent">
              Welcome Back
            </h2>
            <p className="mt-2 text-gray-400">Sign in to your account</p>
          </div>

          {/* User type selection */}
          <div className="flex gap-2 bg-white/5 rounded-lg p-1">
            <button className="flex-1 py-2 px-4 rounded-md bg-gradient-to-r from-pink-500 to-purple-600 text-white font-medium text-sm">
              User Login
            </button>
            <a
              href="/club/login"
              className="flex-1 py-2 px-4 rounded-md text-gray-400 hover:text-white hover:bg-white/10 transition-all duration-300 text-center font-medium text-sm"
            >
              Club Login
            </a>
          </div>

          <LoginForm />
        </div>
      </div>
    </div>
  )
}

import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { LoginForm } from "@/components/auth/login-form"
import Link from "next/link"
import { Sparkles } from "lucide-react"

export default async function LoginPage() {
  // Check if user is already logged in
  const session = await getServerSession(authOptions)

  // If user is logged in, redirect to dashboard
  if (session) {
    redirect("/dashboard")
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-black to-slate-900 text-white overflow-hidden relative">
      {/* Background Effects */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-900/20 via-black to-black" />
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000" />
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-pink-600/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob" />
        <div className="absolute bottom-1/4 left-1/3 w-96 h-96 bg-blue-600/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-4000" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        <div className="absolute inset-0 grid-pattern opacity-20" />
        
        {/* Sparkle Particles */}
        {[...Array(20)].map((_, i) => (
          <div 
            key={i}
            className="absolute rounded-full bg-white/80 animate-sparkle"
            style={{
              width: `${Math.random() * 4 + 2}px`,
              height: `${Math.random() * 4 + 2}px`,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 5}s`,
              animationDuration: `${Math.random() * 3 + 2}s`,
              opacity: Math.random() * 0.5 + 0.3
            }}
          />
        ))}
      </div>

      <div className="flex min-h-screen items-center justify-center px-4 py-12 sm:px-6 lg:px-8 relative z-10">
        <div className="w-full max-w-md space-y-8">
          {/* Logo and Heading */}
          <div className="text-center space-y-6 relative">
            <div className="absolute -top-6 -left-6 w-12 h-12 bg-purple-500/20 rounded-full filter blur-xl animate-pulse" />
            <div className="absolute -bottom-4 -right-6 w-16 h-16 bg-pink-500/20 rounded-full filter blur-xl animate-pulse" />
            
            <div className="relative z-10">
              <div className="relative inline-flex items-center justify-center mb-2">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full blur-lg opacity-50 animate-pulse-glow" />
                <div className="relative">
                  <img
                    className="h-28 w-auto transform transition-transform duration-500 hover:scale-105"
                    src="/stag-it-logo-transparent.png"
                    alt="Stag It Logo"
                  />
                </div>
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-white relative">
                <span className="relative z-10">Welcome Back</span>
                <span className="absolute -bottom-1 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 via-pink-500 to-transparent rounded-full opacity-70" />
              </h2>
              <p className="mt-2 text-gray-400">Sign in to your account</p>
            </div>
          </div>
          
          {/* Toggle Buttons */}
          <div className="flex justify-center mt-6">
            <div className="relative bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-2 w-full max-w-xs">
              <div className="flex gap-2">
                <button className="relative px-6 py-3 rounded-xl font-medium transition-all duration-300 text-white flex-1 text-center group overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl group-hover:from-purple-500 group-hover:to-pink-500 transition-all duration-300" />
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-400 to-pink-400 rounded-xl opacity-0 group-hover:opacity-20 transition-opacity duration-300" />
                  <span className="relative flex items-center justify-center gap-2">
                    <Sparkles className="w-4 h-4 text-white/80 group-hover:animate-pulse" />
                    User Login
                  </span>
                </button>
                <Link
                  href="/club/login"
                  className="relative px-6 py-3 rounded-xl text-gray-300 hover:text-white hover:bg-white/10 transition-all duration-300 font-medium flex-1 text-center group overflow-hidden"
                >
                  <div className="absolute inset-0 group-hover:bg-white/5 transition-colors duration-300" />
                  <span className="relative flex items-center justify-center gap-2">
                    <Sparkles className="w-4 h-4 text-gray-400 group-hover:text-white/80 group-hover:animate-pulse transition-colors duration-300" />
                    Club Login
                  </span>
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-8">
            <LoginForm />
          </div>
        </div>
      </div>
    </div>
  )
}

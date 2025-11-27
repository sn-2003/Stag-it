import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import Image from "next/image"

export default async function StagPage() {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect("/auth/login")
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-black to-slate-900 text-white">
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-pink-900/20 via-black to-purple-900/20" />
        <div className="absolute top-0 left-1/4 w-72 h-72 bg-purple-600/8 rounded-full blur-3xl mix-blend-soft-light" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left: headline, pitch, CTAs, features */}
          <div>
            <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight mb-4">
              Find Your Perfect Stag — Match, Chat, Meet
            </h1>
            <p className="text-gray-300 text-lg mb-6 max-w-xl">
              Stag Matching helps singles discover curated matches nearby. Private chats, smarter matches and real-time invites — built for nights out and meaningful connections.
            </p>

            <div className="flex flex-wrap gap-4 mb-8">
              <a
                href="https://play.google.com/store/apps/details?id=com.stagit.app"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-3 bg-gradient-to-r from-green-600 to-emerald-500 hover:from-green-700 hover:to-emerald-600 text-white px-6 py-3 rounded-xl shadow-lg"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                  <path d="M3.6 1.8L19.2 12l-15.6 10.2V1.8z" fill="white" />
                </svg>
                Get it on Google Play
              </a>

              <button
                disabled
                className="inline-flex items-center gap-2 bg-white/6 text-white px-5 py-3 rounded-xl border border-white/10"
                title="App Store coming soon"
              >
                App Store (coming soon)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-md bg-pink-600/20 flex items-center justify-center text-pink-400">💘</div>
                <div>
                  <h4 className="font-semibold">Curated Matches</h4>
                  <p className="text-gray-400 text-sm">Match recommendations tailored to your vibes and preferences.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-md bg-purple-600/20 flex items-center justify-center text-purple-300">⚡</div>
                <div>
                  <h4 className="font-semibold">Real-time Invites</h4>
                  <p className="text-gray-400 text-sm">See who's heading out and send instant invites to meet up.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-md bg-emerald-600/20 flex items-center justify-center text-emerald-300">🔒</div>
                <div>
                  <h4 className="font-semibold">Private & Secure</h4>
                  <p className="text-gray-400 text-sm">Your location and chats are shared only when you choose to meet.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-md bg-blue-600/20 flex items-center justify-center text-blue-300">🌃</div>
                <div>
                  <h4 className="font-semibold">Designed for Nights Out</h4>
                  <p className="text-gray-400 text-sm">Find people who want the same kind of evening as you do.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: app screenshot / visual */}
          <div className="flex justify-center lg:justify-end">
            <div className="w-[320px] sm:w-[380px] lg:w-[420px] relative">
              <Image
                src="/stagpic.jpg"
                alt="Stag app preview"
                width={420}
                height={820}
                className="rounded-3xl shadow-2xl border border-white/6"
                priority
              />
              
            </div>
          </div>
        </div>

        {/* How it works */}
        <div className="mt-16 bg-white/4 border border-white/6 rounded-2xl p-8">
          <h3 className="text-2xl font-semibold mb-4">How Stag Matching Works</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="space-y-2">
              <div className="text-2xl">1️⃣</div>
              <h4 className="font-medium">Create your vibe</h4>
              <p className="text-gray-300 text-sm">Build a quick profile with photos and interests — camera-first and fast.</p>
            </div>
            <div className="space-y-2">
              <div className="text-2xl">2️⃣</div>
              <h4 className="font-medium">Get curated matches</h4>
              <p className="text-gray-300 text-sm">We surface people who match your preferences and are nearby.</p>
            </div>
            <div className="space-y-2">
              <div className="text-2xl">3️⃣</div>
              <h4 className="font-medium">Chat & meet</h4>
              <p className="text-gray-300 text-sm">Chat privately, send an invite, and meet when you both decide.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
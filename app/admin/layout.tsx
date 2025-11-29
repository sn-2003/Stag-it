import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect('/auth/login')
  }

  // If session exists but user isn't admin, redirect to dashboard
  // `isAdmin` is added to session in auth callbacks
  // @ts-ignore
  if (!session.user?.isAdmin) {
    redirect('/')
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <header className="mb-6">
          <h1 className="text-2xl font-bold">Admin Console</h1>
        </header>
        <main>{children}</main>
      </div>
    </div>
  )
}

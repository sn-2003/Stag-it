import Link from "next/link"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"

export default async function AdminPage() {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect('/auth/login')
  }

  // @ts-ignore
  if (!session.user?.isAdmin) {
    redirect('/')
  }

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 gap-4">
        <Link href="/admin/users" className="block p-6 bg-white/6 rounded-lg hover:bg-white/8">
          <h3 className="text-lg font-semibold">Users</h3>
          <p className="text-gray-300 text-sm">Manage users, suspend accounts, and view profiles.</p>
        </Link>
        <Link href="/admin/clubs" className="block p-6 bg-white/6 rounded-lg hover:bg-white/8">
          <h3 className="text-lg font-semibold">Clubs</h3>
          <p className="text-gray-300 text-sm">View and manage clubs, edit details, and moderate galleries.</p>
        </Link>
        <Link href="/admin/events" className="block p-6 bg-white/6 rounded-lg hover:bg-white/8">
          <h3 className="text-lg font-semibold">Events</h3>
          <p className="text-gray-300 text-sm">Create, edit, and remove events; manage capacities and images.</p>
        </Link>
      </section>
    </div>
  )
}

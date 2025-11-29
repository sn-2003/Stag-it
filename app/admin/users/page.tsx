import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"

function formatDate(date?: Date | string | null) {
  if (!date) return '-'
  const d = new Date(date)
  return d.toLocaleString()
}

function escapeCsvField(value: string) {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return '"' + value.replace(/"/g, '""') + '"'
  }
  return value
}

export default async function AdminUsersPage({ searchParams }: { searchParams?: { page?: string, perPage?: string, q?: string, export?: string } }) {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect('/auth/login')
  }

  // @ts-ignore
  if (!session.user?.isAdmin) {
    redirect('/')
  }

  const page = Math.max(1, parseInt(searchParams?.page || '1'))
  const perPage = Math.min(200, Math.max(10, parseInt(searchParams?.perPage || '25')))
  const q = (searchParams?.q || '').trim()
  const exportCsv = (searchParams?.export || '') === 'csv'

  // Build where clause for search
  const where: any = {}
  if (q) {
    where.OR = [
      { email: { contains: q, mode: 'insensitive' } },
      { name: { contains: q, mode: 'insensitive' } },
      { fullName: { contains: q, mode: 'insensitive' } },
      { id: { contains: q } }
    ]
  }

  const total = await prisma.user.count({ where })
  const users = await prisma.user.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * perPage,
    take: perPage,
    select: {
      id: true,
      email: true,
      fullName: true,
      name: true,
      isAdmin: true,
      isClubOwner: true,
      emailVerified: true,
      photoVerified: true,
      createdAt: true
    }
  })

  // If export requested, emit CSV response
  if (exportCsv) {
    const headers = ['id', 'email', 'name', 'isAdmin', 'isClubOwner', 'emailVerified', 'photoVerified', 'createdAt']
    const rows = users.map(u => ([u.id, u.email || '', (u.fullName || u.name || ''), String(u.isAdmin), String(u.isClubOwner), String(u.emailVerified), String(u.photoVerified), (u.createdAt ? new Date(u.createdAt).toISOString() : '')]))
    const csv = [headers.join(',')].concat(rows.map(r => r.map(c => escapeCsvField(String(c))).join(','))).join('\n')

    return new Response(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="stagit-users-page-${page}.csv"`
      }
    })
  }

  const totalPages = Math.max(1, Math.ceil(total / perPage))

  const baseUrl = (path: string, extra: Record<string,string|number|undefined> = {}) => {
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    params.set('page', String(path === 'prev' ? Math.max(1, page-1) : (path === 'next' ? Math.min(totalPages, page+1) : page)))
    params.set('perPage', String(perPage))
    Object.entries(extra).forEach(([k,v]) => { if (v !== undefined && v !== '') params.set(k, String(v)) })
    return `/admin/users?${params.toString()}`
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-semibold">Users</h2>
        <div className="flex gap-2">
          <form method="get" className="flex items-center gap-2">
            <input name="q" defaultValue={q} placeholder="Search email, name or id" className="px-3 py-2 rounded-md bg-black/40 border border-white/10 text-white text-sm" />
            <input type="hidden" name="perPage" value={String(perPage)} />
            <button type="submit" className="px-3 py-2 bg-purple-600 rounded-md text-white text-sm">Search</button>
          </form>
          <a href={`/admin/users?${new URLSearchParams({ ...(q ? { q } : {}), perPage: String(perPage), export: 'csv' }).toString()}`} className="px-3 py-2 bg-green-600 rounded-md text-white text-sm">Export CSV</a>
        </div>
      </div>

      <div className="overflow-x-auto bg-white/3 rounded-lg border border-white/6">
        <table className="min-w-full text-left">
          <thead className="text-sm text-gray-300 uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Roles</th>
              <th className="px-4 py-3">Email Verified</th>
              <th className="px-4 py-3">Photo Verified</th>
              <th className="px-4 py-3">Created</th>
            </tr>
          </thead>
          <tbody className="text-white text-sm">
            {users.map(user => (
              <tr key={user.id} className="border-t border-white/6 hover:bg-white/2">
                <td className="px-4 py-3 align-top">
                  <div className="font-medium">{user.fullName || user.name || '-'}</div>
                  <div className="text-xs text-gray-400">ID: {user.id}</div>
                </td>
                <td className="px-4 py-3 align-top">{user.email}</td>
                <td className="px-4 py-3 align-top">
                  <div className="flex gap-2 flex-wrap">
                    {user.isAdmin && <span className="text-xs px-2 py-1 bg-purple-600 rounded-full">Admin</span>}
                    {user.isClubOwner && <span className="text-xs px-2 py-1 bg-emerald-600 rounded-full">Club Owner</span>}
                    {!user.isAdmin && !user.isClubOwner && <span className="text-xs px-2 py-1 bg-white/6 rounded-full">User</span>}
                  </div>
                </td>
                <td className="px-4 py-3 align-top">{user.emailVerified ? 'Yes' : 'No'}</td>
                <td className="px-4 py-3 align-top">{user.photoVerified ? 'Yes' : 'No'}</td>
                <td className="px-4 py-3 align-top">{formatDate(user.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <div className="text-sm text-gray-300">Showing {Math.min(total, (page-1)*perPage+1)} - {Math.min(total, page*perPage)} of {total}</div>
        <div className="flex gap-2">
          <a href={baseUrl('prev')} className={`px-3 py-2 rounded-md text-sm ${page<=1? 'bg-white/6 text-gray-400 pointer-events-none' : 'bg-black/40 text-white'}`}>Previous</a>
          <a href={baseUrl('next')} className={`px-3 py-2 rounded-md text-sm ${page>=totalPages? 'bg-white/6 text-gray-400 pointer-events-none' : 'bg-black/40 text-white'}`}>Next</a>
        </div>
      </div>
    </div>
  )
}

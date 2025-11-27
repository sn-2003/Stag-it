import Link from 'next/link'

export default function LandingNavbar() {
  return (
    <header className="bg-white border-b border-slate-100 sticky top-0 z-30">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="text-rose-600 font-bold text-lg">Stag-it</Link>
            <nav className="hidden gap-4 md:flex md:items-center md:ml-6">
              <Link href="/about" className="text-slate-700 hover:text-slate-900">About</Link>
              <Link href="/pricing" className="text-slate-700 hover:text-slate-900">Pricing</Link>
              <Link href="/dashboard" className="text-slate-700 hover:text-slate-900">Dashboard</Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/auth/login" className="hidden sm:inline-flex items-center px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-md">Log in</Link>
            <Link href="/auth/signup" className="inline-flex items-center rounded-md bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-rose-700">Get started</Link>
          </div>
        </div>
      </div>
    </header>
  )
}

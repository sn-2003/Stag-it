import Link from 'next/link'
import { Instagram, Twitter, Linkedin } from 'lucide-react'

export default function LandingFooter() {
  return (
    <footer className="bg-slate-900 text-slate-200">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
          <div>
            <Link href="/" className="text-2xl font-bold text-white">Stag-it</Link>
            <p className="mt-3 text-sm text-slate-400">Community-first dating for real connections.</p>
          </div>

          <div>
            <h4 className="font-semibold text-white">Product</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li><Link href="/about" className="hover:text-white">About</Link></li>
              <li><Link href="/pricing" className="hover:text-white">Pricing</Link></li>
              <li><Link href="/download" className="hover:text-white">Download App</Link></li>
              <li><Link href="/dashboard" className="hover:text-white">Dashboard</Link></li>
              <li><Link href="/privacy" className="hover:text-white">Privacy</Link></li>
              <li><Link href="/terms" className="hover:text-white">Terms</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-white">Connect</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li><a href="mailto:nikhil24112003@gmail.com" className="hover:text-white">Contact</a></li>
              
              <li className="pt-2">
                <div className="flex items-center gap-3">
                  <a href="https://twitter.com/stag_it_in" target="_blank" rel="noreferrer" aria-label="Twitter" className="text-slate-400 hover:text-white">
                    <Twitter className="h-5 w-5" />
                  </a>
                  <a href="https://www.instagram.com/stag_it.in?igsh=ZDkyOXJ4MzExMWo2" target="_blank" rel="noreferrer" aria-label="Instagram" className="text-slate-400 hover:text-white">
                    <Instagram className="h-5 w-5" />
                  </a>
                  
                  <a href="https://www.linkedin.com/company/stag-it/" target="_blank" rel="noreferrer" aria-label="LinkedIn" className="text-slate-400 hover:text-white">
                    <Linkedin className="h-5 w-5" />
                  </a>
                </div>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-800 pt-6 text-sm text-slate-500">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <span>© {new Date().getFullYear()} Stag-it. All rights reserved.</span>
            <div className="flex items-center gap-4">
              <Link href="/privacy" className="hover:text-white">Privacy</Link>
              <Link href="/terms" className="hover:text-white">Terms</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}

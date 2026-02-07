import Link from 'next/link'
import LandingNavbar from '@/components/landing/navbar'
import LandingFooter from '@/components/landing/footer'

export const metadata = {
  title: 'Pricing | Stag-it',
  description: 'Choose a plan that fits your needs — free and paid tiers for more features.'
}

const PRICES: Record<string, Record<string, number>> = {
  STAG_BOOST: { WEEK: 99, MONTH: 199, THREE_MONTHS: 475, SIX_MONTHS: 849, LIFETIME: 0 },
  STAG_PRO:   { WEEK: 149, MONTH: 419, THREE_MONTHS: 1099, SIX_MONTHS: 1999, LIFETIME: 4999 },
}

function Price({ amount }: { amount: number }) {
  if (amount === 0) return <span className="text-sm text-slate-500">Contact us</span>
  return <span className="text-3xl font-bold text-rose-600">₹{amount}</span>
}

export default function PricingPage() {
  return (
    <main>
      <LandingNavbar />
      
      <section className="bg-gradient-to-b from-white to-slate-50">
        <div className="mx-auto max-w-7xl px-6 pt-16 pb-12">
          <div className="text-center">
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">Pricing</h1>
            <p className="mt-6 text-lg leading-7 text-slate-600 max-w-3xl mx-auto">
              Choose a plan that fits how you date. Free forever for basic browsing — upgrade for priority matching, 
              unlimited requests, and profile boosts.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
            {/* Stag Boost full details */}
            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-semibold text-slate-900">Stag Boost</h3>
                  <p className="mt-1 text-sm text-slate-500">For regular daters who want more reach</p>
                </div>
                <div className="text-right">
                  <div className="text-sm text-slate-500">Starting</div>
                  <div className="text-2xl font-bold text-rose-600">₹{PRICES.STAG_BOOST.MONTH}/mo</div>
                </div>
              </div>

              <div className="mt-6">
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {Object.entries(PRICES.STAG_BOOST)
                    .filter(([dur]) => dur !== 'LIFETIME')
                    .map(([dur, amount]) => (
                      <div key={dur} className="rounded-lg border border-slate-100 bg-slate-50 px-4 py-3">
                        <div className="text-sm font-medium text-slate-900">{dur === 'WEEK' ? 'Weekly' : dur === 'MONTH' ? 'Monthly' : dur === 'THREE_MONTHS' ? '3 months' : dur === 'SIX_MONTHS' ? '6 months' : 'Lifetime'}</div>
                        <div className="mt-1 text-sm text-slate-600">{amount === 0 ? 'Contact us' : `₹${amount}`}</div>
                      </div>
                    ))}
                </div>
              </div>

              <div className="mt-6">
                <h4 className="text-sm font-medium text-slate-900">What's included</h4>
                <ul className="mt-3 space-y-2 text-slate-600">
                  <li>• Unlimited likes & backtracks</li>
                  <li>• +2 extra stag requests per month</li>
                  <li>• See who liked you</li>
                  <li>• Priority support</li>
                </ul>
              </div>
            </div>

            {/* Stag Pro full details (highlighted) */}
            <div className="relative rounded-2xl border border-rose-200 bg-gradient-to-b from-white to-rose-50 p-6 shadow-lg">
              <div className="absolute -top-3 right-4 rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold text-white">Most popular</div>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-semibold text-slate-900">Stag Pro</h3>
                  <p className="mt-1 text-sm text-slate-500">For power users — priority placement & boosts</p>
                </div>
                <div className="text-right">
                  <div className="text-sm text-slate-500">Starting</div>
                  <div className="text-2xl font-bold text-rose-600">₹{PRICES.STAG_PRO.MONTH}/mo</div>
                </div>
              </div>

              <div className="mt-6">
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {Object.entries(PRICES.STAG_PRO).map(([dur, amount]) => (
                    <div key={dur} className="rounded-lg border border-slate-100 bg-slate-50 px-4 py-3">
                      <div className="text-sm font-medium text-slate-900">{dur === 'WEEK' ? 'Weekly' : dur === 'MONTH' ? 'Monthly' : dur === 'THREE_MONTHS' ? '3 months' : dur === 'SIX_MONTHS' ? '6 months' : 'Lifetime'}</div>
                      <div className="mt-1 text-sm text-slate-600">{amount === 0 ? 'Contact us' : `₹${amount}`}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6">
                <h4 className="text-sm font-medium text-slate-900">What's included</h4>
                <ul className="mt-3 space-y-2 text-slate-600">
                  <li>• Priority placement in match queues</li>
                  <li>• Unlimited stag requests</li>
                  <li>• Profile boosts & featured placement</li>
                  <li>• Extra weekly compliments</li>
                  <li>• Access to premium events & early access to tickets</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">What's included in premium</h2>
            <p className="text-lg text-slate-600 max-w-3xl mx-auto">
              All the features that help you turn matches into real dates
            </p>
          </div>
          
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-lg bg-slate-50 p-6 shadow-sm">
              <h4 className="font-medium text-slate-900">Priority matching</h4>
              <p className="mt-2 text-sm text-slate-600">Stag Pro users are given priority placement when calculating match recommendations so you reach more people faster.</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-6 shadow-sm">
              <h4 className="font-medium text-slate-900">Unlimited requests</h4>
              <p className="mt-2 text-sm text-slate-600">Send and receive unlimited stag requests, making it easier to coordinate and form real-life meetups.</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-6 shadow-sm">
              <h4 className="font-medium text-slate-900">Profile boosts</h4>
              <p className="mt-2 text-sm text-slate-600">Boosted profiles get more views during event ticket drops and in local discovery feeds.</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-6 shadow-sm">
              <h4 className="font-medium text-slate-900">Premium events</h4>
              <p className="mt-2 text-sm text-slate-600">Access exclusive or early-release events reserved for premium members.</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-6 shadow-sm">
              <h4 className="font-medium text-slate-900">Extra perks</h4>
              <p className="mt-2 text-sm text-slate-600">Extra weekly compliments, priority support, and experiment access for new features.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-rose-600 py-12">
        <div className="mx-auto max-w-7xl px-6 text-center text-white">
          <h3 className="text-2xl font-semibold mb-4">Ready to upgrade your dating game?</h3>
          <p className="text-lg opacity-90 mb-8 max-w-2xl mx-auto">
            Choose a plan and start getting more matches and better connections.
          </p>
          <div className="flex justify-center gap-4">
            <Link href="/auth/signup" className="inline-flex items-center rounded-md bg-white px-8 py-3 text-sm font-semibold text-rose-600 shadow hover:bg-gray-50">
              Start Free Trial
            </Link>
            <Link href="/download" className="inline-flex items-center rounded-md border border-white/30 px-8 py-3 text-sm font-semibold text-white hover:bg-white/10">
              Download App
            </Link>
          </div>
        </div>
      </section>

      <LandingFooter />
    </main>
  )
}

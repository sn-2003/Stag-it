import Link from 'next/link'
import Image from 'next/image'

export default function Benefits() {
  const benefits = [
    { title: 'No awkward first dates', desc: 'Meet at events where the pressure\'s off. Natural conversations in real settings.' },
    { title: 'Real chemistry in person', desc: 'See how people actually are - not their curated dating profile persona.' },
    { title: 'Safer than traditional dating', desc: 'Public events, verified profiles, and mutual connections create a safer dating experience.' }
  ]

  return (
    <section className="bg-white py-16">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid items-center gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold text-slate-900">Why Event Dating Works Better</h2>
            <p className="mt-3 text-slate-600">Traditional dating apps miss the point - connections happen naturally in real situations. We bring dating back to where it works best - at actual events with real people.</p>

            <ul className="mt-6 space-y-4">
              {benefits.map((b) => (
                <li key={b.title} className="flex items-start gap-4">
                  <div className="mt-1 h-8 w-8 flex-none rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">✓</div>
                  <div>
                    <h4 className="font-semibold text-slate-900">{b.title}</h4>
                    <p className="text-sm text-slate-600">{b.desc}</p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-8">
              <Link href="/pricing" className="inline-flex items-center rounded-md border border-rose-600 px-5 py-3 text-sm font-semibold text-rose-600 hover:bg-rose-50">See plans</Link>
              <Link href="/auth/signup" className="ml-3 inline-flex items-center rounded-md bg-rose-600 px-5 py-3 text-sm font-semibold text-white hover:bg-rose-700">Start free</Link>
            </div>
          </div>

          <div className="hidden lg:block">
            <div className="rounded-3xl bg-gradient-to-tr from-pink-50 to-white p-8 shadow-md overflow-hidden">
              <div className="h-72 w-full rounded-xl overflow-hidden">
                <Image
                  src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=1200&auto=format&fit=crop"
                  alt="Group of friends laughing outdoors"
                  width={1200}
                  height={720}
                  className="object-cover h-full w-full"
                  style={{ objectPosition: 'center 30%' }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

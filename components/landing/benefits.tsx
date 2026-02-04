import Link from 'next/link'
import Image from 'next/image'

export default function Benefits() {
  const benefits = [
    { title: 'Less swiping, more meeting', desc: 'Curated events and smart matches that encourage real conversations.' },
    { title: 'Safer dating', desc: 'Profile verification and community moderation to keep things comfortable.' },
    { title: 'Plan with ease', desc: 'In-app scheduling, venue suggestions, and calendar integration.' }
  ]

  return (
    <section className="bg-white py-16">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid items-center gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold text-slate-900">Why Stag-it for dating?</h2>
            <p className="mt-3 text-slate-600">We ditch the repetitive real connection-real profile pitch. We combine community, safety, and planning tools to help you meet people you actually want to meet.</p>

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

import Link from 'next/link'

export default function HowItWorks() {
  const steps = [
    {
      title: 'Find Your Event',
      desc: 'Browse parties, concerts, and college events. See who\'s going and what matches your vibe.'
    },
    {
      title: 'Match One-on-One',
      desc: 'Swipe through people going to the same events. Find your perfect match before you arrive.'
    },
    {
      title: 'Partner Up & Connect',
      desc: 'Send or accept stag requests to pair up for events, confirm your match, and just enjoy the event together'
    }
  ]

  return (
    <section className="bg-slate-50 py-16">
      <div className="mx-auto max-w-7xl px-6">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-2xl font-bold text-slate-900">How Event Dating Works</h2>
          <p className="mt-3 text-slate-600">Three taps to find your match. From browsing events to meeting someone special - dating that actually makes sense.</p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
          {steps.map((s) => (
            <div key={s.title} className="rounded-lg bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-900">{s.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{s.desc}</p>
            </div>
          ))}
        </div>

        
      </div>
    </section>
  )
}

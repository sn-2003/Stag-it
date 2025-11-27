import Link from 'next/link'

export default function HowItWorks() {
  const steps = [
    {
      title: 'Create a profile',
      desc: 'Share what matters — interests, favourite spots, and the kind of dates you enjoy.'
    },
    {
      title: 'Join curated events',
      desc: 'Pick from small-group events and themed meetups so you meet people naturally.'
    },
    {
      title: 'Partner Up and Connect',
      desc: 'Send or accept stag requests to pair up for events, confirm your match, and coordinate details via secure chat and notifications.'
    }
  ]

  return (
    <section className="bg-slate-50 py-16">
      <div className="mx-auto max-w-7xl px-6">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-2xl font-bold text-slate-900">How it works</h2>
          <p className="mt-3 text-slate-600">A simple flow that makes meeting people less awkward and more intentional.</p>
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

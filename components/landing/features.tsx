export default function Features() {
  const items = [
    {
      title: 'Smart Matching & Stag Requests',
      desc: 'Request a stag partner or get matched using interest and event-based signals — designed to move you from chat to a real meetup.'
    },
    {
      title: 'Verified Profiles',
      desc: 'Optional face-verification workflow with automated checks and manual review paths to add a verified badge and increase trust.'
    },
    {
      title: 'Location & Neighborhood Discovery',
      desc: 'Find matches nearby with filters for neighbourhoods, times and favorite venues.'
    },
    {
      title: 'Privacy & Safety Controls',
      desc: 'Granular visibility settings, reporting tools, and notification controls so you stay in control of your experience.'
    },
    {
      title: 'In-app Chat & Notifications',
      desc: 'Secure messaging with match confirmations and push notifications for reminders and updates.'
    },
    {
      title: 'Subscription Perks',
      desc: 'Upgrade for priority placement, extra requests, profile boosts and other entitlements.'
    }
  ];

  return (
    <section className="bg-white py-16">
      <div className="mx-auto max-w-7xl px-6">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-2xl font-bold text-slate-900">Features that help you turn matches into dates</h2>
          <p className="mt-3 text-slate-600">Built for safety, real-life meetups, and easy planning — everything you need to go from matching to meeting.</p>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it) => (
            <div key={it.title} className="rounded-lg border border-slate-100 bg-slate-50 p-4 sm:p-6">
              <h3 className="text-base sm:text-lg font-semibold text-slate-900">{it.title}</h3>
              <p className="mt-2 text-xs sm:text-sm text-slate-600">{it.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

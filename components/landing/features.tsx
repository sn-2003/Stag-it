export default function Features() {
  const items = [
    {
      title: 'Event Matchmaking',
      desc: 'Find someone going to the same party, concert, or college event. Match one-on-one before you arrive.'
    },
    {
      title: 'Stag System',
      desc: 'Need a +1 for that event? Find your perfect plus-one or volunteer to be someone\'s date.'
    },
    {
      title: 'Pre-Event Icebreaker',
      desc: 'Chat before you meet. Break the ice, plan your meetup, and build chemistry before arriving.'
    },
    {
      title: 'Real People, Real Connections',
      desc: 'Verified profiles and real students. No catfishes, just genuine people looking to connect.'
    },
    {
      title: 'Event Discovery',
      desc: 'Browse parties, concerts, and college events. Find where your match will be tonight.'
    },
    {
      title: 'Smart & Safe Dating',
      desc: 'Meet at public events with verified people. Safer than blind dates, more natural than apps.'
    }
  ];

  return (
    <section className="bg-white py-16">
      <div className="mx-auto max-w-7xl px-6">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-2xl font-bold text-slate-900">Built for the Party Generation</h2>
          <p className="mt-3 text-slate-600">We get it - dating apps are cringe. We built something that actually fits your lifestyle. Find your people, hit the party, make memories.</p>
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

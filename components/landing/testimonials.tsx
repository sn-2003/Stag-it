export default function Testimonials() {
  const quotes = [
    {
      name: 'Aisha',
      city: 'Bengaluru',
      text: 'I met my now-partner at a Stag-it group date — it felt safe and fun. The follow-up planning tools made it easy.'
    },
    {
      name: 'Rohit',
      city: 'Mumbai',
      text: 'The neighborhood filtering helped me find someone with similar hangout spots. We clicked instantly.'
    },
    {
      name: 'Nina',
      city: 'Delhi',
      text: 'Verified profiles and community events made me feel secure trying dating again.'
    }
  ];

  return (
    <section className="bg-rose-50 py-16">
      <div className="mx-auto max-w-7xl px-6">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-2xl font-bold text-rose-800">Stories from our community</h2>
          <p className="mt-3 text-rose-700">Real people, real dates, real outcomes.</p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
          {quotes.map((q) => (
            <blockquote key={q.name} className="rounded-lg bg-white p-6 shadow-sm">
              <p className="text-sm text-slate-700">“{q.text}”</p>
              <footer className="mt-4 text-xs text-slate-500">— {q.name}, {q.city}</footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}

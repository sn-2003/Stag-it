import Link from 'next/link';

export default function CtaStrip() {
  return (
    <section className="bg-gradient-to-r from-rose-600 to-pink-500 py-12">
      <div className="mx-auto max-w-7xl px-6 text-center text-white">
        <h3 className="text-2xl font-semibold">Ready to meet people who get you?</h3>
        <p className="mt-2 max-w-2xl mx-auto text-sm opacity-90">Download the Stag-it app to start matching, joining events, and planning real dates.</p>

        <div className="mt-6 flex justify-center gap-4">
          <Link href="/download" className="inline-flex items-center rounded-md bg-white px-5 py-3 text-sm font-semibold text-rose-600 shadow hover:opacity-90">
            Get the app
          </Link>
          <Link href="/signup" className="inline-flex items-center rounded-md border border-white/30 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10">
            Create account
          </Link>
        </div>
      </div>
    </section>
  );
}

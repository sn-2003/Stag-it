import Link from 'next/link';
import Image from 'next/image';

export default function Hero() {
  return (
    <section className="bg-gradient-to-b from-white to-slate-50">
      <div className="mx-auto max-w-7xl px-6 pt-6 pb-12 lg:flex lg:items-center lg:gap-12 lg:pt-8 lg:pb-16">
        <div className="mx-auto max-w-2xl text-center lg:mx-0 lg:flex-1 lg:text-left">
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Real people. Real dates. Real connections.
          </h1>
          <p className="mt-6 text-lg leading-7 text-slate-600">
            Stag-it brings community-first dating to your city — curated events, verified profiles, and
            date planning tools that turn matches into meetups. Designed for people who want more than
            surface-level swipes.
          </p>

          <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:items-start lg:items-center">
            <Link
              href="/signup"
              className="inline-flex items-center rounded-md bg-rose-600 px-5 py-3 text-sm font-semibold text-white shadow hover:bg-rose-700"
            >
              Create free account
            </Link>

            <div className="mt-2 sm:mt-0 sm:ml-3">
              <a
                href="#"
                aria-label="Get it on Google Play"
                className="inline-flex items-center rounded-md bg-slate-900 px-4 py-2 text-sm shadow-sm hover:bg-slate-800"
              >
                <svg className="mr-3 h-5 w-5 text-white" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M4.5 3.5L16.6 11 4.5 18.5V3.5zM19.5 12L4.5 21.5V2.5L19.5 12zM16.6 11L4.5 3.5v15L16.6 13 16.6 11z" />
                </svg>
                <span className="text-left">
                  <span className="block text-xs text-white/90">Get it on</span>
                  <span className="font-medium text-white">Google Play</span>
                </span>
              </a>
            </div>
          </div>

          <div className="mt-8">
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-sm text-slate-600">
              <li className="flex items-start gap-3">✅ Safe & verified matches</li>
              <li className="flex items-start gap-3">🎟️ Curated events and venues</li>
              <li className="flex items-start gap-3">📍 Neighborhood-focused discovery</li>
              <li className="flex items-start gap-3">🗓️ Built-in date planner</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 lg:mt-0 lg:flex-1">
          <div className="mx-auto max-w-md overflow-hidden rounded-3xl bg-gradient-to-tr from-rose-50 to-white p-6 shadow-lg sm:max-w-xl">
            <div className="h-96 w-full rounded-xl overflow-hidden">
              <Image
                src="https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=1600&auto=format&fit=crop"
                alt="Couple smiling on a date"
                width={1200}
                height={800}
                className="object-cover h-full w-full"
                priority={false}
              />
            </div>
            <p className="mt-4 text-center text-sm text-slate-500">Mobile-first experience — matches, events, and plans in one app</p>
          </div>
        </div>
      </div>

      
    </section>
  );
}


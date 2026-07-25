import Link from 'next/link';
import Image from 'next/image';

export default function Hero() {
  return (
    <section className="bg-gradient-to-b from-white to-slate-50">
      <div className="mx-auto max-w-7xl px-6 pt-6 pb-12 lg:flex lg:items-center lg:gap-12 lg:pt-8 lg:pb-16">
        <div className="mx-auto max-w-2xl text-center lg:mx-0 lg:flex-1 lg:text-left">
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Pair Up And Vibe
            <span className="block text-rose-600">At Real Events</span>
          </h1>
          <p className="mt-6 text-lg leading-7 text-slate-600">
            Skip the endless swiping and awkward first dates. Find someone going to the same party, concert, or college event. Meet naturally, connect authentically.
          </p>

          <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:items-start lg:items-center">
            <Link
              href="/download"
              className="inline-flex items-center rounded-md bg-rose-600 px-5 py-3 text-sm font-semibold text-white shadow hover:bg-rose-700"
            >
              Download App
            </Link>
          </div>

          <div className="mt-8">
              <ul className="grid grid-cols-2 gap-2 text-sm text-slate-600">
              <li className="flex items-start gap-3">🎉 Match before events</li>
              <li className="flex items-start gap-3">🍻 Real connections</li>
              <li className="flex items-start gap-3">💕 Skip awkward dates</li>
              <li className="flex items-start gap-3">🗓️ Meet naturally</li>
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
            <p className="mt-4 text-center text-sm text-slate-500">From awkward swipes to authentic connections - meet your person at tonight's event</p>
          </div>
        </div>
      </div>

      
    </section>
  );
}


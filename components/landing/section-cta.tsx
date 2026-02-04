import Link from 'next/link'

export default function SectionCta({
  title = 'Ready to meet people who get you?',
  subtitle = 'Download the app or create your free account today.'
}: { title?: string; subtitle?: string }) {
  return (
    <section className="bg-rose-600 py-10 text-white">
      <div className="mx-auto max-w-7xl px-6 text-center">
        <h3 className="text-xl font-semibold">{title}</h3>
        <p className="mt-2 text-sm opacity-90">{subtitle}</p>

        <div className="mt-4 flex justify-center gap-3">
          <Link href="/download" className="inline-flex items-center rounded-md bg-white px-5 py-2 text-sm font-semibold text-rose-600">Get the app</Link>
          <Link href="/auth/signup" className="inline-flex items-center rounded-md border border-white/30 px-5 py-2 text-sm font-semibold text-white">Create account</Link>
        </div>
      </div>
    </section>
  )
}

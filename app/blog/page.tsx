import Link from "next/link"
import LandingNavbar from "@/components/landing/navbar"
import LandingFooter from "@/components/landing/footer"
import { getAllPostsMeta } from "@/lib/blog"

export const dynamic = "force-static"

export default function BlogIndexPage() {
  const posts = getAllPostsMeta()

  return (
    <main>
      <LandingNavbar />

      <section className="bg-gradient-to-b from-slate-950 via-black to-slate-900 text-white">
        <div className="mx-auto max-w-5xl px-6 py-16 sm:py-24">
          <div className="text-center">
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">Blog</h1>
            <p className="mt-4 text-slate-300">
              Updates, guides, and event-first dating tips from the Stag-it team.
            </p>
          </div>

          <div className="mt-12 grid gap-6">
            {posts.map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="group rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl p-6 sm:p-8 hover:bg-white/10 transition-colors"
              >
                <div className="flex flex-col gap-3">
                  <div className="text-sm text-slate-400">{post.date}</div>
                  <h2 className="text-2xl font-bold text-white group-hover:underline underline-offset-4">
                    {post.title}
                  </h2>
                  <p className="text-slate-300 leading-relaxed">{post.description}</p>

                  {post.tags?.length ? (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {post.tags.map((t) => (
                        <span
                          key={t}
                          className="rounded-full border border-white/10 bg-black/30 px-3 py-1 text-xs text-slate-300"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-12 text-center">
            <Link href="/" className="text-slate-300 hover:text-white underline underline-offset-4">
              Back to home
            </Link>
          </div>
        </div>
      </section>

      <LandingFooter />
    </main>
  )
}

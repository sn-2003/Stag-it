import { notFound } from "next/navigation"
import type { Metadata } from "next"
import Link from "next/link"
import LandingNavbar from "@/components/landing/navbar"
import LandingFooter from "@/components/landing/footer"
import { getAllPostsMeta, getPostBySlug } from "@/lib/blog"

export const dynamic = "force-static"

export function generateStaticParams() {
  return getAllPostsMeta().map((p) => ({ slug: p.slug }))
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const post = getPostBySlug(params.slug)
  if (!post) return {}

  return {
    title: post.title,
    description: post.description,
    alternates: {
      canonical: `/blog/${post.slug}`,
    },
    openGraph: {
      title: post.title,
      description: post.description,
      type: "article",
      url: `/blog/${post.slug}`,
    },
  }
}

export default function BlogPostPage({ params }: { params: { slug: string } }) {
  const post = getPostBySlug(params.slug)
  if (!post) notFound()

  return (
    <main>
      <LandingNavbar />

      <section className="bg-gradient-to-b from-slate-950 via-black to-slate-900 text-white">
        <div className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
          <div className="mb-10">
            <div className="text-sm text-slate-400">{post.date}</div>
            <h1 className="mt-3 text-4xl sm:text-5xl font-extrabold tracking-tight">{post.title}</h1>
            <p className="mt-4 text-slate-300">{post.description}</p>

            {post.author ? (
              <div className="mt-4 text-sm text-slate-400">By {post.author}</div>
            ) : null}

            {post.tags?.length ? (
              <div className="mt-4 flex flex-wrap gap-2">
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

          <div className="rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl p-6 sm:p-10">
            <article
              className="prose prose-invert prose-slate max-w-none text-left prose-headings:scroll-mt-24 prose-a:text-rose-300 prose-p:leading-7 prose-p:my-4 prose-headings:mt-8 prose-headings:mb-4 prose-li:my-2 prose-ul:my-6 prose-ol:my-6 prose-li:leading-7"
              dangerouslySetInnerHTML={{ __html: post.contentHtml }}
            />
          </div>

          <div className="mt-12 flex items-center justify-between">
            <Link href="/blog" className="text-slate-300 hover:text-white underline underline-offset-4">
              ← Back to blog
            </Link>
            <Link href="/download" className="text-slate-300 hover:text-white underline underline-offset-4">
              Get the app
            </Link>
          </div>
        </div>
      </section>

      <LandingFooter />
    </main>
  )
}

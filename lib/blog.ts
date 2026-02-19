import fs from "fs"
import path from "path"
import matter from "gray-matter"
import { marked } from "marked"

export type BlogPostMeta = {
  slug: string
  title: string
  description: string
  date: string
  author?: string
  tags?: string[]
}

export type BlogPost = BlogPostMeta & {
  contentHtml: string
}

const BLOG_DIR = path.join(process.cwd(), "content", "blog")

function normalizeSlugFromFilename(filename: string) {
  const base = filename.replace(/\.md$/, "")
  // Support filenames like `01-title` by stripping numeric prefix
  return base.replace(/^\d+-/, "")
}

export function getAllPostFiles() {
  if (!fs.existsSync(BLOG_DIR)) return []
  return fs
    .readdirSync(BLOG_DIR)
    .filter((f) => f.endsWith(".md"))
    .sort()
}

export function getAllPostsMeta(): BlogPostMeta[] {
  const files = getAllPostFiles()
  return files
    .map((file) => {
      const fullPath = path.join(BLOG_DIR, file)
      const raw = fs.readFileSync(fullPath, "utf8")
      const { data } = matter(raw)

      return {
        slug: normalizeSlugFromFilename(file),
        title: String(data.title || ""),
        description: String(data.description || ""),
        date: String(data.date || ""),
        author: data.author ? String(data.author) : undefined,
        tags: Array.isArray(data.tags) ? data.tags.map(String) : undefined,
      }
    })
    .filter((p) => p.slug && p.title)
    .sort((a, b) => (a.date < b.date ? 1 : -1))
}

export function getPostBySlug(slug: string): BlogPost | null {
  const files = getAllPostFiles()
  const file = files.find((f) => normalizeSlugFromFilename(f) === slug)
  if (!file) return null

  const fullPath = path.join(BLOG_DIR, file)
  const raw = fs.readFileSync(fullPath, "utf8")
  const { data, content } = matter(raw)

  const contentHtml = marked.parse(content) as string

  return {
    slug,
    title: String(data.title || ""),
    description: String(data.description || ""),
    date: String(data.date || ""),
    author: data.author ? String(data.author) : undefined,
    tags: Array.isArray(data.tags) ? data.tags.map(String) : undefined,
    contentHtml,
  }
}

import { prisma } from "@/lib/prisma"
import type { MetadataRoute } from "next"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000"
  const now = new Date()

  const marketing: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/download`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/events`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.8,
    },
  ]

  const events = await prisma.event.findMany({
    where: {
      status: "PUBLISHED",
    },
    select: {
      id: true,
      updatedAt: true,
      eventDate: true,
    },
    orderBy: {
      updatedAt: "desc",
    },
  })

  const eventUrls: MetadataRoute.Sitemap = events.map((e) => ({
    url: `${baseUrl}/events/${e.id}`,
    lastModified: e.updatedAt ?? e.eventDate ?? now,
    changeFrequency: "weekly",
    priority: 0.7,
  }))

  return [...marketing, ...eventUrls]
}

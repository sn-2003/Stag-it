import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import ClubsListing from "@/components/clubs/clubs-listing"

export default async function ClubsPage() {
  const session = await getServerSession(authOptions)

  const clubs = await prisma.club.findMany({
    include: {
      _count: {
        select: {
          events: {
            where: {
              status: 'PUBLISHED',
              eventDate: {
                gte: new Date(),
              },
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  })

  return <ClubsListing clubs={clubs as any} user={session?.user || null} />
}

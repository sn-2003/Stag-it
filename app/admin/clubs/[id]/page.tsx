import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import EditClubForm from './_edit-client'

type Props = { params: { id: string } }

export default async function ClubEditPage({ params }: Props) {
  const { id } = params

  const club = await prisma.club.findUnique({
    where: { id },
    include: { galleryImages: { orderBy: { createdAt: 'asc' } }, owner: { select: { id: true, email: true } } }
  })

  if (!club) return notFound()

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-4">Edit Club — {club.name}</h2>
      {/* Render client-side edit form with initial data */}
      {/* @ts-ignore server -> client prop */}
      <EditClubForm initialClub={club} />
    </div>
  )
}

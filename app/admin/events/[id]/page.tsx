import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import EditEventForm from './_edit-client'

type Props = { params: { id: string } }

export default async function EventEditPage({ params }: Props) {
  const { id } = params
  const ev = await prisma.event.findUnique({ where: { id }, include: { ticketTypes: true, categories: { include: { category: true } } } })
  if (!ev) return notFound()

  const clubs = await prisma.club.findMany({ take: 200, orderBy: { name: 'asc' }, select: { id: true, name: true } })

  // @ts-ignore pass server data to client
  return <EditEventForm initialEvent={ev} clubs={clubs} />
}

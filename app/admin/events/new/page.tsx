import { prisma } from '@/lib/prisma'
import NewEventForm from './_form-client'

export default async function AdminEventsNewPage() {
  // fetch clubs for selector
  const clubs = await prisma.club.findMany({ take: 200, orderBy: { name: 'asc' }, select: { id: true, name: true } })

  // pass clubs to client form
  // @ts-ignore
  return <NewEventForm clubs={clubs} />
}

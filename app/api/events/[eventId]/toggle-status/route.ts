import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth.config';
import { prisma } from '@/lib/prisma';

export async function PATCH(
  request: Request,
  { params }: { params: { eventId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const { eventId } = params;
    const data = await request.json();

    // Verify the user owns the event's club
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: { club: true }
    });

    if (!event) {
      return new NextResponse('Event not found', { status: 404 });
    }

    if (event.club.ownerId !== session.user.id) {
      return new NextResponse('Unauthorized', { status: 403 });
    }

    // Toggle the event's isActive status
    const updatedEvent = await prisma.event.update({
      where: { id: eventId },
      data: {
        isActive: data.isActive
      }
    });

    return NextResponse.json(updatedEvent);
  } catch (error) {
    console.error('Error toggling event status:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}

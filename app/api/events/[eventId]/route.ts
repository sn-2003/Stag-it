import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function PUT(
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

    // Update the event
    const updatedEvent = await prisma.event.update({
      where: { id: eventId },
      data: {
        title: data.title,
        description: data.description,
        eventDate: new Date(data.eventDate),
        startTime: data.startTime,
        endTime: data.endTime,
        ticketPrice: parseFloat(data.ticketPrice),
        maxCapacity: data.maxCapacity ? parseInt(data.maxCapacity) : null,
        eventType: data.eventType,
        ageRestriction: parseInt(data.ageRestriction),
        imageUrl: data.imageUrl,
      },
    });

    return NextResponse.json(updatedEvent);
  } catch (error) {
    console.error('Error updating event:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { eventId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const { eventId } = params;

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

    // Delete the event
    await prisma.event.delete({
      where: { id: eventId },
    });

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('Error deleting event:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}

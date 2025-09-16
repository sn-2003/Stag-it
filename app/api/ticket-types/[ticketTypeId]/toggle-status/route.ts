import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth.config';
import { prisma } from '@/lib/prisma';

export async function PATCH(
  request: Request,
  { params }: { params: { ticketTypeId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const { ticketTypeId } = params;
    const data = await request.json();

    // Get the ticket type and verify ownership through the event
    const ticketType = await prisma.ticketType.findUnique({
      where: { id: ticketTypeId },
      include: {
        event: {
          include: {
            club: true
          }
        }
      }
    });

    if (!ticketType) {
      return new NextResponse('Ticket type not found', { status: 404 });
    }

    if (ticketType.event.club.ownerId !== session.user.id) {
      return new NextResponse('Unauthorized', { status: 403 });
    }

    // Toggle the ticket type's isActive status
    const updatedTicketType = await prisma.ticketType.update({
      where: { id: ticketTypeId },
      data: {
        isActive: data.isActive
      }
    });

    return NextResponse.json(updatedTicketType);
  } catch (error) {
    console.error('Error toggling ticket type status:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}

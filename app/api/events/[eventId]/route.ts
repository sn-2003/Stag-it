import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth.config';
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

    // Prepare the update data
    const updateData: any = {
      title: data.title,
      description: data.description,
      eventDate: new Date(data.eventDate),
      startTime: data.startTime,
      endTime: data.endTime,
      maxCapacity: data.maxCapacity ? parseInt(data.maxCapacity) : null,
      eventType: data.eventType,
      ageRestriction: parseInt(data.ageRestriction),
      imageUrl: data.imageUrl,
      paymentMethod: data.paymentMethod || 'PHONEPE',
    };

    // Only include whatsappNumber if payment method is WHATSAPP
    if (data.paymentMethod === 'WHATSAPP' && data.whatsappNumber) {
      updateData.whatsappNumber = data.whatsappNumber;
    } else {
      updateData.whatsappNumber = null;
    }

    // Update the event
    const updatedEvent = await prisma.event.update({
      where: { id: eventId },
      data: updateData,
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
    // Log request headers for debugging
    const headers = Object.fromEntries(request.headers.entries());
    console.log('Request headers:', JSON.stringify(headers, null, 2));
    
    // Get the session with error handling
    let session;
    try {
      session = await getServerSession(authOptions);
      
      // Detailed session logging
      console.log('Session data:', {
        hasSession: !!session,
        hasUser: !!session?.user,
        userId: session?.user?.id,
        userEmail: session?.user?.email,
        sessionExpires: session?.expires,
        sessionKeys: session ? Object.keys(session) : []
      });
    } catch (error) {
      console.error('Error getting session:', error);
      return new NextResponse(
        JSON.stringify({
          success: false,
          error: 'SESSION_ERROR',
          message: 'Error retrieving session',
          details: error instanceof Error ? error.message : 'Unknown error'
        }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }
    
    // Check for valid session and user ID
    if (!session?.user?.id) {
      console.error('No valid session or user ID found');
      return new NextResponse(
        JSON.stringify({ 
          success: false,
          error: 'UNAUTHORIZED',
          message: 'Please sign in to perform this action',
          details: {
            hasSession: !!session,
            hasUser: !!session?.user,
            sessionKeys: session ? Object.keys(session) : []
          }
        }), 
        { 
          status: 401, 
          headers: { 
            'Content-Type': 'application/json',
            'WWW-Authenticate': 'Bearer',
          } 
        }
      );
    }

    const { eventId } = params;
    if (!eventId) {
      return new NextResponse('Event ID is required', { status: 400 });
    }

    // Verify the user owns the event's club
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: { 
        club: {
          select: {
            ownerId: true
          }
        } 
      }
    });

    if (!event) {
      return new NextResponse('Event not found', { status: 404 });
    }

    console.log('Session user ID:', session.user.id);
    console.log('Club owner ID:', event.club.ownerId);

    console.log('Session user ID:', session.user.id);
    console.log('Club owner ID:', event.club.ownerId);
    
    if (event.club.ownerId !== session.user.id) {
      console.error(`User ${session.user.id} is not the owner of club ${event.club.ownerId}`);
      return new NextResponse(
        JSON.stringify({ 
          error: 'You do not have permission to delete this event',
          userId: session.user.id,
          ownerId: event.club.ownerId
        }), 
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Delete the event and all its dependencies in the correct order
    await prisma.$transaction(async (tx) => {
      // First, delete payment items (they reference ticket types)
      await tx.paymentItem.deleteMany({
        where: {
          ticketType: {
            eventId: eventId
          }
        }
      });
      
      // Then delete tickets (they reference event and ticket types)
      await tx.ticket.deleteMany({
        where: { eventId: eventId }
      });
      
      // Then delete payments (they reference event)
      await tx.payment.deleteMany({
        where: { eventId: eventId }
      });
      
      // Then delete ticket types (they reference event)
      await tx.ticketType.deleteMany({
        where: { eventId: eventId }
      });
      
      // Finally delete event categories
      await tx.eventCategory.deleteMany({
        where: { eventId: eventId }
      });
      
      // Now delete the event itself
      await tx.event.delete({
        where: { id: eventId },
      });
    });

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('Error deleting event:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}

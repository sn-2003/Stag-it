"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Users, 
  IndianRupee, 
  Music, 
  Star,
  Share2,
  Heart,
  ArrowLeft,
  Ticket,
  Pencil,
  Trash2
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useSession } from "next-auth/react"
import dynamic from "next/dynamic"
import Script from 'next/script'
import EditEventForm from "./edit-event-form"
import { toast } from "sonner"
import { initializePhonePePayment, redirectToPhonePeCheckout } from "@/lib/phonepe-payment"

// Define the Ticket interface for TypeScript
declare global {
  interface Window {
    PhonePe: any;
  }
}

interface Ticket {
  id: string;
  userId: string;
  eventId: string;
  ticketTypeId: string;
  paymentId?: string | null;
  ticketNumber: string;
  qrCodeData: string;
  purchaseDate: string | Date;
  ticketStatus: string;
  entryTime: string | Date | null;
  amountPaid: number;
  paymentMethod: string;
  quantity: number;
  usedAt: string | Date | null;
  attendeeName?: string | null;
  attendeeEmail?: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
}

// Dynamically import the EventRegistration component to avoid SSR issues with browser APIs
const EventRegistration = dynamic<{
  event: Event;
  userProfile: {
    id: string;
    full_name: string;
    email: string | null;
    phone: string | null;
    dateOfBirth: string | null;
  };
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
}>(
  () => import("./event-registration-new") as any,
  { 
    ssr: false, 
    loading: () => <div className="p-8 text-center text-white">Loading registration form...</div> 
  }
)

interface Club {
  id: string
  name: string
  logoUrl?: string
  location: string
  phone?: string
  musicGenres?: string[]
  isVerified: boolean
  ownerId: string
}

interface Ticket {
  id: string
  userId: string
  eventId: string
  ticketTypeId: string
  paymentId?: string | null
  ticketNumber: string
  qrCodeData: string
  purchaseDate: Date | string
  ticketStatus: string
  entryTime: Date | string | null
  amountPaid: number
  paymentMethod: string
  quantity: number
  usedAt: Date | string | null
  attendeeName?: string | null
  attendeeEmail?: string | null
  createdAt: Date | string
  updatedAt: Date | string
  ticketType?: {
    id: string
    name: string
    price: number | { toNumber: () => number }
    description?: string | null
  }
}

interface UserProfile {
  id: string
  name?: string | null
  email?: string | null
  phone?: string | null
  dateOfBirth?: string | null
}

interface Event {
  id: string;
  title: string;
  description: string | null;
  eventDate: string | Date;
  startTime: string | Date;
  endTime?: string | Date | null;
  ticketPrice: number;
  maxCapacity?: number | null;
  currentRegistrations: number;
  eventType: string;
  ageRestriction: number;
  imageUrl?: string | null;
  status?: string;
  isActive?: boolean;
  dressCode?: string | null;
  musicGenre?: string | null;
  paymentMethod?: 'PHONEPE' | 'WHATSAPP';
  whatsappNumber?: string | null;
  categories?: Array<{
    category: {
      id: string;
      name: string;
    };
  }>;
  ticketTypes?: Array<{
    id: string;
    name: string;
    description?: string | null;
    price: number;
    maxQuantity?: number | null;
    soldCount: number;
    quantity?: number | null;
    sold?: number;
    isActive?: boolean;
    validFrom?: Date | null;
    validUntil?: Date | null;
  }>;
  club: Club;
  _count?: {
    tickets: number;
  };
}

interface EventDetailsProps {
  event: Event
  existingTicket: Ticket | null
  userProfile: UserProfile | null
}

export default function EventDetails({ event: initialEvent, existingTicket, userProfile: initialUserProfile }: EventDetailsProps) {
  const [event, setEvent] = useState<Event>(initialEvent as Event);
  const [userProfile, setUserProfile] = useState(initialUserProfile);
  const [isEditing, setIsEditing] = useState(false);
  const [showRegistration, setShowRegistration] = useState(false);
  const [selectedTicketTypeId, setSelectedTicketTypeId] = useState<string | null>(null);
  
  // Filter active ticket types
  const activeTicketTypes = event.ticketTypes?.filter(tt => tt.isActive !== false) || [];
  const isEventActive = event.isActive !== false;
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  
  const { data: session } = useSession() as { data: any }
  const router = useRouter()
  
  // Format user profile to match EventRegistration component's expected shape
  const formattedUserProfile = initialUserProfile ? {
    id: initialUserProfile.id,
    full_name: initialUserProfile.name || '',
    email: initialUserProfile.email || null,
    phone: initialUserProfile.phone || null,
    dateOfBirth: initialUserProfile.dateOfBirth || null
  } : null;

  const loadPhonePe = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (window.PhonePe) {
        resolve(true);
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://mercury-uat.phonepe.com/web/bundle/checkout.js';
      script.async = true;
      script.onload = () => {
        console.log('PhonePe script loaded successfully');
        resolve(true);
      };
      script.onerror = () => {
        console.error('Failed to load PhonePe script');
        resolve(false);
      };
      document.body.appendChild(script);
    });
  };


  const handleBuyClick = (ticketTypeId: string) => {
    if (!formattedUserProfile) {
      toast.error('You must be logged in to purchase a ticket.');
      router.push('/auth/login?callbackUrl=' + encodeURIComponent(window.location.href));
      return;
    }
    
    setSelectedTicketTypeId(ticketTypeId);
    setShowRegistration(true);
  };

  const handleRegistrationComplete = async (formData: any) => {
    try {
      setShowRegistration(false);
      if (!formattedUserProfile) {
        throw new Error('User not authenticated');
      }

      // Check if we have tickets selected
      if (!formData.tickets || formData.tickets.length === 0) {
        throw new Error('No tickets selected');
      }

      // Calculate total amount for all ticket types
      let subtotalAmount = 0;
      for (const ticket of formData.tickets) {
        const ticketType = activeTicketTypes.find(t => t.id === ticket.ticketTypeId);
        if (!ticketType) {
          throw new Error(`Ticket type ${ticket.ticketTypeId} is not available for purchase`);
        }
        const price = typeof ticketType.price === 'number' ? ticketType.price : Number(ticketType.price);
        subtotalAmount += price * ticket.quantity;
      }
      
      // Calculate platform fee (3%)
      const platformFeeRate = 0.03;
      const platformFee = Math.round(subtotalAmount * platformFeeRate);
      const totalAmount = subtotalAmount + platformFee;
      
      // For now, we'll process all tickets as a single payment
      // The API will create PaymentItems for each ticket type
      const registrationData = {
        eventId: event.id,
        tickets: formData.tickets, // Send all tickets
        subtotalAmount: subtotalAmount,
        platformFee: platformFee,
        platformFeeRate: platformFeeRate,
        totalAmount: totalAmount,
        attendeeInfo: {
          fullName: formData.attendeeInfo.fullName,
          email: formData.attendeeInfo.email,
          phone: formData.attendeeInfo.phone,
          dateOfBirth: formData.attendeeInfo.dateOfBirth,
          emergencyContact: formData.attendeeInfo.emergencyContact,
          specialRequirements: formData.attendeeInfo.specialRequirements,
        },
        guests: formData.guests.map((guest: any) => ({
          fullName: guest.full_name,
          email: guest.email,
          phone: guest.phone,
        })),
      };

      // Process payment with registration data
      await processPayment(registrationData);
    } catch (error: any) {
      console.error('Registration failed:', error);
      toast.error(error.message || 'Failed to process registration. Please try again.');
    }
  };

  const processPayment = async (registrationData: any) => {
    if (!formattedUserProfile) {
      throw new Error('User not authenticated');
    }

    setIsProcessingPayment(true);
    setShowPaymentModal(true);
    
    try {
      // Validate all ticket types
      const validatedTickets = [];
      for (const ticket of registrationData.tickets) {
        const ticketType = activeTicketTypes.find(t => t.id === ticket.ticketTypeId);
        if (!ticketType) {
          console.error('Ticket type not found or inactive:', ticket.ticketTypeId);
          throw new Error(`Ticket type ${ticket.ticketTypeId} is not available for purchase`);
        }
        validatedTickets.push({ ...ticket, ticketType });
      }
      
      // Use the total amount calculated in handleRegistrationComplete (includes platform fee)
      const totalAmount = registrationData.totalAmount;
      const subtotalAmount = registrationData.subtotalAmount;
      const platformFee = registrationData.platformFee;
      const platformFeeRate = subtotalAmount > 0 ? platformFee / subtotalAmount : 0.03;
      
      // Create order with registration data
      const requestBody = {
        eventId: registrationData.eventId,
        userId: session?.user?.id,
        tickets: registrationData.tickets.map((ticket: any) => ({
          ticketTypeId: ticket.ticketTypeId,
          quantity: ticket.quantity || 1
        })),
        amount: totalAmount,
        userProfile: {
          name: registrationData.attendeeInfo.fullName,
          email: registrationData.attendeeInfo.email,
          phone: registrationData.attendeeInfo.phone
        },
        // Include additional data as metadata
        metadata: {
          eventTitle: event.title,
          ticketTypes: validatedTickets.map(t => t.ticketType.name).join(', '),
          totalAmount: totalAmount,
          paymentMethod: 'PHONEPE',
          subtotalAmount,
          platformFee,
          platformFeeRate: registrationData.platformFeeRate,
          guests: registrationData.guests
        }
      };
      
      // Use different API endpoint based on payment method
      const apiEndpoint = event.paymentMethod === 'WHATSAPP' 
        ? '/api/payments/create-whatsapp-payment'
        : '/api/payments/phonepe-create-order';
      
      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.accessToken}`
        },
        body: JSON.stringify(requestBody),
      });

      const responseData = await response.json();

      if (!response.ok) {
        console.error('processPayment - API error:', responseData);
        throw new Error(responseData.error || responseData.message || 'Failed to process payment');
      }

      // Handle free ticket purchases
      if (responseData.isFree) {
        toast.success('Free tickets confirmed successfully!');
        setShowPaymentModal(false);
        setIsProcessingPayment(false);
        router.push(responseData.redirectUrl);
        return;
      }

      // Handle WhatsApp payment flow
      if (event.paymentMethod === 'WHATSAPP') {
        
        // Try to get WhatsApp number from response first, then fall back to event data
        const whatsappNumber = responseData.whatsappNumber || event.whatsappNumber || event.club?.phone;
        
        // Build detailed message with ticket and payment information
        const ticketDetails = registrationData.tickets.map((ticket: any) => {
          const ticketType = activeTicketTypes.find(tt => tt.id === ticket.ticketTypeId && tt.isActive);
          return `• ${ticket.quantity}x ${ticketType?.name || 'Ticket'}: ₹${ticketType?.price || 0} x ${ticket.quantity} = ₹${(ticketType?.price || 0) * ticket.quantity}`;
        }).join('\n');
        
        const message = `Hi! I'd like to purchase tickets for *${event.title}*.
        
*Ticket Details:*
${ticketDetails}

*Subtotal:* ₹${registrationData.subtotalAmount}
*Payment Charge (3%):* ₹${registrationData.platformFee}
*Total Amount:* ₹${registrationData.totalAmount}

*Attendee Information:*
• Name: ${registrationData.attendeeInfo.fullName}
• Email: ${registrationData.attendeeInfo.email}
• Phone: ${registrationData.attendeeInfo.phone}

Booking from Stag-It`;
        
        console.log('WhatsApp payment details:', { whatsappNumber, message, eventWhatsApp: event.whatsappNumber, clubPhone: event.club?.phone });
        
        if (!whatsappNumber) {
          console.error('No WhatsApp number found in response or event data');
          throw new Error('No WhatsApp number available for this event. Please contact the event organizer.');
        }
        
        // Format WhatsApp number (remove any non-digit characters)
        const formattedNumber = whatsappNumber.replace(/\D/g, '');
        const whatsappUrl = `https://wa.me/${formattedNumber}?text=${encodeURIComponent(message)}`;
        
        console.log('Opening WhatsApp URL:', whatsappUrl);
        window.open(whatsappUrl, '_blank');
        
        // Show success message
        toast.success('Opening WhatsApp to complete your payment. Please contact the organizer with the payment details.');
        
        // Close the modal after a delay
        setTimeout(() => {
          setShowPaymentModal(false);
          router.push(`/dashboard/tickets`);
        }, 3000);
        
        return;
      }
      
      
      // Prepare PhonePe payment request
      const phonePePaymentRequest = {
        amount: totalAmount,
        eventId: event.id,
        ticketTypeId: validatedTickets.length > 0 ? validatedTickets[0].ticketTypeId : undefined,
        quantity: validatedTickets.length > 0 ? validatedTickets[0].quantity : 1,
        tickets: validatedTickets.length > 1 ? validatedTickets.map(t => ({
          ticketTypeId: t.ticketTypeId,
          quantity: t.quantity
        })) : undefined,
        subtotalAmount: subtotalAmount,
        platformFee: platformFee,
        platformFeeRate: platformFeeRate
      };


      // Initialize PhonePe payment
      const phonePeResponse = await initializePhonePePayment(
        phonePePaymentRequest,
        session?.user?.accessToken || ''
      );

      if (!phonePeResponse.success || !phonePeResponse.data) {
        console.error('PhonePe payment initialization failed:', phonePeResponse);
        throw new Error(phonePeResponse.message || 'Failed to initialize PhonePe payment');
      }


      // Redirect to PhonePe checkout page
      toast.success('Redirecting to PhonePe for payment completion...');
      redirectToPhonePeCheckout(phonePeResponse.data.redirectUrl);
      
      // Note: The modal will be closed and processing state reset after redirect
      // The actual payment completion will be handled by the callback URL
    } catch (error) {
      console.error('Payment initialization failed:', error);
      setShowPaymentModal(false);
      setIsProcessingPayment(false);
      if (error instanceof Error) {
        toast.error(`Payment failed: ${error.message}`);
      } else {
        toast.error('An unknown error occurred during payment initialization.');
      }
    }
  };

  const isOwner = session?.user?.id && event?.club?.ownerId 
    ? session.user.id === event.club.ownerId 
    : false

  const handleUpdateEvent = (updatedEvent: Event) => {
    setEvent(updatedEvent)
    setIsEditing(false)
    toast.success('Event updated successfully')
  }

  const handleDeleteEvent = async () => {
    if (!confirm('Are you sure you want to delete this event? This action cannot be undone.')) {
      return
    }

    try {
      const response = await fetch(`/api/events/${event.id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete event')
      }

      toast.success('Event deleted successfully')
      router.push('/dashboard/events')
    } catch (error) {
      console.error('Error deleting event:', error)
      toast.error('Failed to delete event. Please try again.')
    }
  }

  const formatDate = (date: string | Date) => {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return dateObj.toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    })
  }

  const formatTime = (time: string | Date) => {
    const timeObj = typeof time === 'string' ? new Date(`1970-01-01T${time}`) : time;
    return timeObj.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
  }

  // Create a new date object that combines the event date with its start time
  const getEventDateTime = () => {
    const eventDate = new Date(event.eventDate);
    const [hours, minutes] = event.startTime.toString().split(':').map(Number);
    eventDate.setHours(hours, minutes, 0, 0);
    return eventDate;
  };

  const eventDateTime = getEventDateTime();
  const currentDateTime = new Date();
  
  const isEventPast = eventDateTime < currentDateTime;
  const isEventToday = new Date(event.eventDate).toDateString() === currentDateTime.toDateString()

  const containerClasses = "min-h-screen bg-gradient-to-br from-slate-950 via-black to-slate-900 text-white";
  const contentWrapperClasses = "relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8";

  const BackgroundEffects = () => (
    <div className="fixed inset-0 z-0">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-900/20 via-black to-black" />
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000" />
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-pink-600/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob" />
      <div className="absolute bottom-1/4 left-1/3 w-96 h-96 bg-blue-600/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-4000" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
    </div>
  );

  if (isEditing) {
    return (
      <div className={containerClasses}>
        <BackgroundEffects />
        <div className={contentWrapperClasses}>
          <div className="flex justify-between items-center mb-6">
            <Button 
              variant="ghost" 
              onClick={() => setIsEditing(false)}
              className="text-gray-300 hover:text-white hover:bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2 transition-all duration-300 hover:scale-105"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Event
            </Button>
          </div>
          
          <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden p-6">
            <EditEventForm 
              event={event}
              onCancel={() => setIsEditing(false)}
              onSuccess={handleUpdateEvent}
            />
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className={containerClasses}>
      <BackgroundEffects />
      <div className={contentWrapperClasses}>
      <div className="flex justify-between items-center mb-6">
        <Link href={session?.user ? "/dashboard/events" : "/"}>
          <Button
            variant="ghost"
            size="sm"
            className="text-gray-300 hover:text-white hover:bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2 transition-all duration-300 hover:scale-105"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            {session?.user ? "Back to Events" : "Back to Home"}
          </Button>
        </Link>
        
        {isOwner && (
          <div className="flex space-x-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-1"
            >
              <Pencil className="w-4 h-4" />
              Edit
            </Button>
            <Button 
              variant="destructive" 
              size="sm" 
              onClick={handleDeleteEvent}
              className="flex items-center gap-1"
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </Button>
          </div>
        )}
      </div>

      {/* Event Header */}
      <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden mb-8">
        {/* Mobile Layout - Single Column */}
        <div className="md:hidden">
          <div className="relative aspect-w-2 aspect-h-4 min-h-[40rem]">
            {event.imageUrl && (
              <Image
                src={event.imageUrl}
                alt={event.title}
                fill
                className="object-cover"
              />
            )}
            
            {/* Event Info Overlay */}
            <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/90 to-transparent">
              {event.club && (
                <div className="flex items-center gap-2 mb-2">
                  {event.club.logoUrl && (
                    <Image
                      src={event.club.logoUrl}
                      alt={event.club.name}
                      width={32}
                      height={32}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  )}
                  <span className="text-white font-medium">{event.club.name}</span>
                  {event.club.isVerified && <Star className="w-4 h-4 text-yellow-400" />}
                </div>
              )}
              <h1 className="text-3xl font-bold text-white mb-2">{event.title}</h1>
              <div className="flex flex-wrap items-center gap-4 text-gray-300">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  <span>{formatDate(event.eventDate)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  <span>{formatTime(event.startTime)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-green-400 font-semibold">
                    {activeTicketTypes.length > 0 
                      ? `From ₹${Math.min(...activeTicketTypes.map(tt => tt.price))}`
                      : `₹${event.ticketPrice}`
                    }
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Desktop Layout - Two Columns */}
        <div className="hidden md:block">
          <div className="grid md:grid-cols-2 gap-8 lg:gap-12 p-8">
            {/* Left Column - Image */}
            <div className="relative aspect-w-2 aspect-h-3 min-h-[32rem]">
              {event.imageUrl && (
                <Image
                  src={event.imageUrl}
                  alt={event.title}
                  fill
                  className="object-cover rounded-2xl"
                />
              )}
            </div>
            
            {/* Right Column - Event Info */}
            <div className="flex flex-col justify-center space-y-6">
              {event.club && (
                <div className="flex items-center gap-3">
                  {event.club.logoUrl && (
                    <Image
                      src={event.club.logoUrl}
                      alt={event.club.name}
                      width={40}
                      height={40}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  )}
                  <div>
                    <span className="text-white font-medium text-lg">{event.club.name}</span>
                    {event.club.isVerified && <Star className="w-4 h-4 text-yellow-400 inline ml-2" />}
                  </div>
                </div>
              )}
              
              <h1 className="text-3xl lg:text-4x4 font-bold text-white">{event.title}</h1>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-purple-500/10 rounded-xl">
                    <Calendar className="w-6 h-6 text-purple-400" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Date</p>
                    <p className="text-white font-medium text-lg">{formatDate(event.eventDate)}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-purple-500/10 rounded-xl">
                    <Clock className="w-6 h-6 text-purple-400" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Time</p>
                    <p className="text-white font-medium text-lg">{formatTime(event.startTime)}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-purple-500/10 rounded-xl">
                    <MapPin className="w-6 h-6 text-purple-400" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Venue</p>
                    <p className="text-white font-medium text-lg">{event.club?.name || 'Venue not specified'}</p>
                    <p className="text-sm text-gray-400">{event.club?.location || ''}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-purple-500/10 rounded-xl">
                    <IndianRupee className="w-6 h-6 text-purple-400" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Price</p>
                    <p className="text-green-400 font-bold text-xl">
                      {activeTicketTypes.length > 0 
                        ? `From ₹${Math.min(...activeTicketTypes.map(tt => tt.price))}`
                        : `₹${event.ticketPrice}`
                      }
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <CardContent className="p-6">
          <div className="grid md:grid-cols-3 gap-8 lg:gap-12">
            {/* Main Content */}
            <div className="md:col-span-2 space-y-8 lg:space-y-10">
              {/* Description */}
              <div className="space-y-4">
                <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">About This Event</h2>
                <div className="whitespace-pre-line text-gray-300 leading-relaxed space-y-4 text-lg">
                  {event.description || 'No description provided.'}
                </div>
              </div>

              {/* Event Details */}
              <div>
                <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400 mb-4">Event Details</h2>
                <div className="grid md:grid-cols-2 gap-4">
                  {/* Categories */}
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-purple-500/10 rounded-lg">
                      <Music className="w-5 h-5 text-purple-400" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Categories</p>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {event.categories && event.categories.length > 0 ? (
                          event.categories.map(({ category }) => (
                            <span key={category.id} className="px-2 py-1 text-xs rounded-full bg-purple-900/50 text-purple-200">
                              {category.name}
                            </span>
                          ))
                        ) : (
                          <span className="text-gray-400">No categories</span>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-purple-500/10 rounded-lg">
                      <Calendar className="w-5 h-5 text-purple-400" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Date</p>
                      <p className="text-white font-medium">{formatDate(event.eventDate)}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-purple-500/10 rounded-lg">
                      <Clock className="w-5 h-5 text-purple-400" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Time</p>
                      <p className="text-white font-medium">
                        {formatTime(event.startTime)}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-purple-500/10 rounded-lg">
                      <MapPin className="w-5 h-5 text-purple-400" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Venue</p>
                      <p className="text-white font-medium">{event.club?.name || 'Venue not specified'}</p>
                      <p className="text-sm text-gray-400">{event.club?.location || ''}</p>
                    </div>
                  </div>
                  
                  
                </div>

                {Array.isArray(event.club?.musicGenres) && event.club.musicGenres.length > 0 && (
                  <div className="mt-4 flex items-start gap-3">
                    <div className="p-2 bg-purple-500/10 rounded-lg">
                      <Music className="w-5 h-5 text-purple-400" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Music Genres</p>
                      <p className="text-white font-medium">
                        {event.club?.musicGenres?.join(', ') || ''}
                      </p>
                    </div>
                  </div>
                )}

                {event.ageRestriction > 0 && (
                  <div className="mt-4 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                    <h4 className="text-white font-medium mb-1">Age Restriction</h4>
                    <p className="text-yellow-300 text-sm">{event.ageRestriction}+ only</p>
                  </div>
                )}
              </div>
            </div>

            {/* Sidebar - Ticket Info */}
            <div className="space-y-6 lg:space-y-8 sticky top-24">
              <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Ticket className="w-5 h-5 text-purple-400" />
                    Ticket Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {!isEventActive ? (
                    <div className="text-center py-4">
                      <Badge className="w-full justify-center bg-red-500/20 text-red-400 border-red-500/30 py-2">
                        Bookings are closed
                      </Badge>
                      <p className="text-gray-400 text-sm mt-2">This event is not currently accepting registrations</p>
                    </div>
                  ) : activeTicketTypes.length > 0 ? (
                    <div className="space-y-3">
                      <h4 className="text-white font-medium">Ticket Types</h4>
                      {activeTicketTypes.map((ticketType) => (
                        <div key={ticketType.id} className="p-3 bg-white/5 rounded-lg flex flex-col justify-between">
                          <div>
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="text-white font-medium">{ticketType.name}</p>
                                {ticketType.description && (
                                  <p className="text-gray-400 text-sm mt-1">{ticketType.description}</p>
                                )}
                              </div>
                              <p className="text-green-400 font-bold text-lg">₹{ticketType.price}</p>
                            </div>
                            {ticketType.maxQuantity && (
                              <p className="text-gray-500 text-xs mt-1">
                                {ticketType.soldCount}/{ticketType.maxQuantity} sold
                              </p>
                            )}
                          </div>
                          <div className="mt-3">
                            {ticketType.maxQuantity && ticketType.soldCount >= ticketType.maxQuantity && (
                              <Button disabled className="w-full bg-gray-600 cursor-not-allowed">
                                Sold Out
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : event.ticketTypes && event.ticketTypes.length > 0 ? (
                    <div className="text-center py-4">
                      <Badge className="w-full justify-center bg-red-500/20 text-red-400 border-red-500/30 py-2">
                        No tickets available
                      </Badge>
                      <p className="text-gray-400 text-sm mt-2">All ticket types are currently paused</p>
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <p className="text-3xl font-bold text-green-400">₹{event.ticketPrice}</p>
                      <p className="text-gray-400">per person</p>
                    </div>
                  )}

                  {existingTicket ? (
                    <div className="space-y-3">
                      <Badge className="w-full justify-center bg-green-500/20 text-green-400 border-green-500/30 py-2">
                        ✓ You have a ticket
                      </Badge>
                      <Link href="/dashboard/tickets" className="block">
                        <Button className="w-full bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700">
                          View My Ticket
                        </Button>
                      </Link>
                    </div>
                  ) : isEventPast ? (
                    <Badge className="w-full justify-center bg-gray-500/20 text-gray-400 border-gray-500/30 py-2">
                      Event has ended
                    </Badge>
                  ) : (
                    <div className="space-y-3">
                      {isEventToday && (
                        <Badge className="w-full justify-center bg-red-500/20 text-red-400 border-red-500/30 py-2">
                          Event is today!
                        </Badge>
                      )}
                      {session?.user ? (
                        <Button
                          onClick={() => handleBuyClick(activeTicketTypes[0]?.id as string)}
                          disabled={!isEventActive || activeTicketTypes.length === 0}
                          className={`w-full transition-all duration-300 transform hover:scale-105 ${isEventActive && activeTicketTypes.length > 0 ? 'bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white' : 'bg-gray-600 cursor-not-allowed'}`}
                        >
                          <Ticket className="w-4 h-4 mr-2" />
                          {!isEventActive ? 'Booking Closed' : activeTicketTypes.length === 0 ? 'No Tickets Available' : 'Buy Ticket'}
                        </Button>
                      ) : (
                        <Link href="/auth/login" className="block">
                          <Button className="w-full bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white">
                            Sign in to Register
                          </Button>
                        </Link>
                      )}
                    </div>
                  )}

                  <div className="text-xs text-gray-400 space-y-1 pt-2">
                    <p>• Tickets are non-refundable</p>
                    <p>• Valid ID required at entry</p>
                    <p>• No outside food or drinks</p>
                  </div>
                </CardContent>
              </Card>

              {/* Share Buttons */}
              <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl">
                <CardHeader>
                  <CardTitle className="text-white text-lg">Share This Event</CardTitle>
                </CardHeader>
                <CardContent className="flex justify-center gap-4">
                  <Button 
                    variant="outline" 
                    size="icon" 
                    className="rounded-full"
                    onClick={async (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      
                      // Fetch the event image if available
                      const files: File[] = [];
                      if (event.imageUrl) {
                        try {
                          const response = await fetch(event.imageUrl);
                          const blob = await response.blob();
                          const file = new File([blob], 'event-image.jpg', { type: blob.type });
                          files.push(file);
                        } catch (error) {
                          console.error('Error fetching event image:', error);
                        }
                      }

                      const shareData: any = {
                        title: event.title,
                        text: `Check out ${event.title} at ${event.club.name} on ${new Date(event.eventDate).toLocaleDateString()}`,
                        url: window.location.href,
                      };
                      
                      // Add files to share data if available (some browsers support this)
                      if (files.length > 0 && navigator.canShare && navigator.canShare({ files })) {
                        shareData.files = files;
                      }

                      // Function to copy text to clipboard
                      const copyToClipboard = async (text: string) => {
                        try {
                          if (navigator.clipboard) {
                            await navigator.clipboard.writeText(text);
                            return true;
                          }
                          
                          // Fallback for older browsers
                          const textArea = document.createElement('textarea');
                          textArea.value = text;
                          textArea.style.position = 'fixed';
                          textArea.style.left = '0';
                          textArea.style.top = '0';
                          textArea.style.opacity = '0';
                          document.body.appendChild(textArea);
                          textArea.focus();
                          textArea.select();
                          
                          try {
                            const successful = document.execCommand('copy');
                            return successful;
                          } finally {
                            document.body.removeChild(textArea);
                          }
                        } catch (err) {
                          console.error('Failed to copy:', err);
                          return false;
                        }
                      };

                      try {
                        // Try Web Share API first (mobile)
                        if (navigator.share) {
                          await navigator.share(shareData);
                        } else {
                          // Fallback to clipboard copy
                          const success = await copyToClipboard(shareData.url);
                          if (success) {
                            toast.success('Link copied to clipboard!');
                          } else {
                            toast(
                              <div className="flex flex-col space-y-2">
                                <span>Could not copy automatically. Please copy this link:</span>
                                <div className="flex items-center bg-gray-800 p-2 rounded">
                                  <code className="text-sm break-all">{shareData.url}</code>
                                  <Button 
                                    size="sm" 
                                    variant="ghost" 
                                    className="ml-2"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      copyToClipboard(shareData.url).then(success => {
                                        if (success) {
                                          toast.success('Link copied!');
                                        }
                                      });
                                    }}
                                  >
                                    Copy
                                  </Button>
                                </div>
                              </div>,
                              { duration: 10000 }
                            );
                          }
                        }
                      } catch (err) {
                        console.error('Error sharing:', err);
                        // If sharing fails, try to copy to clipboard
                        await copyToClipboard(shareData.url);
                        toast.success('Link copied to clipboard!');
                      }
                    }}
                    title="Share this event"
                    aria-label="Share this event"
                  >
                    <Share2 className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </CardContent>
      </Card>

      </div>
      <Script
        id="phonepe-checkout-js"
        src="https://mercury-uat.phonepe.com/web/bundle/checkout.js"
      />
      
{showRegistration && selectedTicketTypeId && formattedUserProfile && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-2xl p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">Complete Registration</h3>
              <button 
                onClick={() => setShowRegistration(false)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            
            <EventRegistration
              event={event}
              userProfile={formattedUserProfile}
              onClose={() => setShowRegistration(false)}
              onSubmit={handleRegistrationComplete}
            />
          </div>
        </div>
      )}
    </div>
  )
}

"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { X, User, AlertCircle } from "lucide-react"
import { useRouter } from "next/navigation"

interface GuestInfo {
  id: string;
  full_name: string;
  email: string;
  phone: string;
}

interface EventRegistrationProps {
  event: {
    id: string;
    title: string;
    ticketTypes: {
      id: string;
      name: string;
      description: string;
      price: number;
      maxQuantity: number | null;
      soldCount: number;
    }[];
    ageRestriction: number;
    eventDate: string;
    startTime: string;
    club: {
      id: string;
      name: string;
    };
  };
  userProfile: {
    id: string;
    full_name: string;
    email: string;
    phone: string;
    dateOfBirth: string | null;
  };
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
}

const EventRegistration = ({ event, userProfile, onClose, onSubmit }: EventRegistrationProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  
  // Function to format date for HTML5 date input (YYYY-MM-DD)
  const formatDateForInput = (dateString: string | null | undefined) => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "";
      return date.toISOString().split('T')[0];
    } catch (error) {
      console.error('Error formatting date:', error);
      return "";
    }
  };
  
  const formattedDate = formatDateForInput(userProfile?.dateOfBirth ?? undefined);
  
  const [formData, setFormData] = useState({
    full_name: userProfile?.full_name || "",
    email: userProfile?.email || "",
    phone: userProfile?.phone || "",
    date_of_birth: formattedDate,
    emergency_contact: "",
    special_requirements: "",
    ticketQuantities: event.ticketTypes.reduce((acc, type) => ({
      ...acc,
      [type.id]: 0
    }), {} as Record<string, number>),
    guests: [] as GuestInfo[],
    agree_terms: false,
  });

  // Calculate selected tickets and their total quantities/prices
  const selectedTickets = event.ticketTypes
    .filter(t => (formData.ticketQuantities[t.id] || 0) > 0);
    
  const totalTickets = selectedTickets.reduce(
    (sum, ticket) => sum + (formData.ticketQuantities[ticket.id] || 0), 
    0
  );
  
  const totalPrice = selectedTickets.reduce(
    (sum, ticket) => sum + (ticket.price * (formData.ticketQuantities[ticket.id] || 0)), 
    0
  );
  
  // Update guests array when total tickets change
  useEffect(() => {
    const currentGuestCount = formData.guests.length;
    const requiredGuestCount = Math.max(0, totalTickets - 1);
    
    if (currentGuestCount < requiredGuestCount) {
      // Add missing guest slots
      const newGuests = [...formData.guests];
      for (let i = currentGuestCount; i < requiredGuestCount; i++) {
        newGuests.push({
          id: `guest-${Date.now()}-${i}`,
          full_name: "",
          email: "",
          phone: ""
        });
      }
      setFormData(prev => ({ ...prev, guests: newGuests }));
    } else if (currentGuestCount > requiredGuestCount) {
      // Remove extra guest slots
      setFormData(prev => ({
        ...prev,
        guests: prev.guests.slice(0, requiredGuestCount)
      }));
    }
  }, [totalTickets, formData.guests.length]);

  const handleInputChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleGuestChange = (index: number, field: keyof GuestInfo, value: string) => {
    const updatedGuests = [...formData.guests];
    updatedGuests[index] = { ...updatedGuests[index], [field]: value };
    setFormData(prev => ({ ...prev, guests: updatedGuests }));
  };

  const handleTicketQuantityChange = (ticketTypeId: string, quantity: number) => {
    // Ensure quantity is a number and not negative
    const newQuantity = Math.max(0, Number(quantity) || 0);
    
    setFormData(prev => ({
      ...prev,
      ticketQuantities: {
        ...prev.ticketQuantities,
        [ticketTypeId]: newQuantity
      },
      // Update guests array based on total quantity
      guests: Array.from({ length: Math.max(0, Object.values({
        ...prev.ticketQuantities,
        [ticketTypeId]: newQuantity
      }).reduce((sum, qty) => sum + qty, 0) - 1) }, (_, i) => 
        prev.guests[i] || { 
          id: Date.now().toString() + i, 
          full_name: "", 
          email: "", 
          phone: "" 
        }
      )
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      // Validate form data
      if (!formData.full_name || !formData.email || !formData.phone) {
        throw new Error("Please fill in all required fields");
      }

      // Check if at least one ticket is selected
      const totalTickets = Object.values(formData.ticketQuantities).reduce((sum, qty) => sum + qty, 0);
      if (totalTickets < 1) {
        throw new Error("Please select at least one ticket");
      }

      // Validate ticket availability
      for (const [ticketTypeId, quantity] of Object.entries(formData.ticketQuantities)) {
        if (quantity > 0) {
          const ticketType = event.ticketTypes.find(t => t.id === ticketTypeId);
          if (ticketType && ticketType.maxQuantity !== null && 
              ticketType.soldCount + quantity > ticketType.maxQuantity) {
            throw new Error(`Not enough ${ticketType.name} tickets available`);
          }
        }
      }

      // Prepare registration data
      const registrationData = {
        eventId: event.id,
        tickets: Object.entries(formData.ticketQuantities)
          .filter(([_, qty]) => qty > 0)
          .map(([ticketTypeId, quantity]) => ({
            ticketTypeId,
            quantity,
          })),
        attendeeInfo: {
          fullName: formData.full_name,
          email: formData.email,
          phone: formData.phone,
          dateOfBirth: formData.date_of_birth,
          emergencyContact: formData.emergency_contact,
          specialRequirements: formData.special_requirements,
        },
        guests: formData.guests,
      };

      await onSubmit(registrationData);
      onClose();
    } catch (err) {
      console.error("Registration error:", err);
      setError(err instanceof Error ? err.message : "Failed to register for event");
    } finally {
      setIsLoading(false);
    }
  };

  const isTicketAvailable = (ticketType: typeof event.ticketTypes[0]) => 
    ticketType.maxQuantity === null || 
    ticketType.soldCount < ticketType.maxQuantity;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="bg-white/10 border-purple-500/30 backdrop-blur-md max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-white">
            Register for {event.title}
          </CardTitle>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={onClose} 
            className="text-gray-400 hover:text-white"
            disabled={isLoading}
          >
            <X className="w-4 h-4" />
          </Button>
        </CardHeader>
        
        <CardContent>
          {error && (
            <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 text-red-200 rounded-md flex items-start gap-2">
              <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Ticket Selection */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-white">Ticket Information</h3>
              
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-300">Ticket Selection</h3>
                {event.ticketTypes.map((ticketType) => (
                  <div key={ticketType.id} className="bg-gray-800 p-4 rounded-lg">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-medium text-white">{ticketType.name}</h4>
                        <p className="text-sm text-gray-400">₹{ticketType.price.toFixed(2)}</p>
                        {ticketType.description && (
                          <p className="text-sm text-gray-400 mt-1">{ticketType.description}</p>
                        )}
                        {ticketType.maxQuantity !== null && (
                          <p className="text-xs text-gray-500 mt-1">
                            {ticketType.maxQuantity - ticketType.soldCount} remaining
                          </p>
                        )}
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="text-white border-gray-600 hover:bg-gray-700"
                          onClick={() => handleTicketQuantityChange(ticketType.id, (formData.ticketQuantities[ticketType.id] || 0) - 1)}
                          disabled={(formData.ticketQuantities[ticketType.id] || 0) <= 0}
                        >
                          -
                        </Button>
                        <span className="w-8 text-center">
                          {formData.ticketQuantities[ticketType.id] || 0}
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="text-white border-gray-600 hover:bg-gray-700"
                          onClick={() => handleTicketQuantityChange(ticketType.id, (formData.ticketQuantities[ticketType.id] || 0) + 1)}
                          disabled={
                            ticketType.maxQuantity !== null && 
                            (formData.ticketQuantities[ticketType.id] || 0) >= (ticketType.maxQuantity - ticketType.soldCount)
                          }
                        >
                          +
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="bg-gray-800 p-4 rounded-lg">
                <h3 className="text-lg font-medium text-gray-300 mb-3">Order Summary</h3>
                {selectedTickets.length === 0 ? (
                  <p className="text-gray-400 text-sm">No tickets selected</p>
                ) : (
                  <div className="space-y-2">
                    {selectedTickets.map(ticketType => (
                      <div key={ticketType.id} className="flex justify-between">
                        <span className="text-gray-300">
                          {ticketType.name} × {formData.ticketQuantities[ticketType.id]}
                        </span>
                        <span className="text-white">
                          ₹{(ticketType.price * (formData.ticketQuantities[ticketType.id] || 0)).toFixed(2)}
                        </span>
                      </div>
                    ))}
                    <div className="border-t border-gray-700 my-2"></div>
                    
                    {/* Subtotal */}
                    <div className="flex justify-between text-gray-300">
                      <span>Subtotal</span>
                      <span>₹{totalPrice.toFixed(2)}</span>
                    </div>
                    
                    {/* Platform Fee */}
                    <div className="flex justify-between text-gray-300">
                      <span>Platform Fee (3%)</span>
                      <span>₹{Math.round(totalPrice * 0.03).toFixed(2)}</span>
                    </div>
                    
                    <div className="border-t border-gray-700 my-2"></div>
                    
                    {/* Total */}
                    <div className="flex justify-between font-medium text-lg">
                      <span>Total</span>
                      <span className="text-white">
                        ₹{(totalPrice + Math.round(totalPrice * 0.03)).toFixed(2)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Price Summary */}
            </div>

            {/* Attendee Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-white">Your Information</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="full_name" className="text-gray-300">
                    Full Name *
                  </Label>
                  <Input
                    id="full_name"
                    value={formData.full_name}
                    onChange={(e) => handleInputChange("full_name", e.target.value)}
                    className="bg-white/10 border-purple-500/50 text-white"
                    required
                    disabled={isLoading}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-gray-300">
                    Email *
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange("email", e.target.value)}
                    className="bg-white/10 border-purple-500/50 text-white"
                    required
                    disabled={isLoading}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-gray-300">
                    Phone Number *
                  </Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => handleInputChange("phone", e.target.value)}
                    className="bg-white/10 border-purple-500/50 text-white"
                    required
                    disabled={isLoading}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="date_of_birth" className="text-gray-300">
                    Date of Birth *
                  </Label>
                  <Input
                    id="date_of_birth"
                    type="date"
                    value={formData.date_of_birth}
                    onChange={(e) => handleInputChange("date_of_birth", e.target.value)}
                    className="bg-white/10 border-purple-500/50 text-white"
                    required
                    disabled={isLoading || !!userProfile?.dateOfBirth}
                    placeholder={userProfile?.dateOfBirth ? undefined : "Select your date of birth"}
                  />
                  {userProfile?.dateOfBirth && (
                    <p className="text-xs text-gray-400">Date of birth fetched from your profile</p>
                  )}
                </div>
                
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="emergency_contact" className="text-gray-300">
                    Emergency Contact
                  </Label>
                  <Input
                    id="emergency_contact"
                    value={formData.emergency_contact}
                    onChange={(e) => handleInputChange("emergency_contact", e.target.value)}
                    className="bg-white/10 border-purple-500/50 text-white"
                    placeholder="Name and phone number"
                    disabled={isLoading}
                  />
                </div>
                
                
              </div>
            </div>

            {/* Guest Information */}
            {totalTickets > 1 && (
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-white">Guest Information</h3>
                <p className="text-sm text-gray-400">
                  Please provide details for {totalTickets - 1} guest{totalTickets > 2 ? 's' : ''}.
                </p>
                
                <div className="space-y-6">
                  {formData.guests.map((guest, index) => (
                    <div key={guest.id} className="bg-white/5 p-4 rounded-lg border border-white/10 space-y-4">
                      <h4 className="font-medium text-white">Guest {index + 1}</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor={`guest-${index}-name`} className="text-gray-300">
                            Full Name *
                          </Label>
                          <Input
                            id={`guest-${index}-name`}
                            value={guest.full_name}
                            onChange={(e) => handleGuestChange(index, 'full_name', e.target.value)}
                            className="bg-white/10 border-purple-500/50 text-white"
                            required
                            disabled={isLoading}
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor={`guest-${index}-email`} className="text-gray-300">
                            Email *
                          </Label>
                          <Input
                            id={`guest-${index}-email`}
                            type="email"
                            value={guest.email}
                            onChange={(e) => handleGuestChange(index, 'email', e.target.value)}
                            className="bg-white/10 border-purple-500/50 text-white"
                            required
                            disabled={isLoading}
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor={`guest-${index}-phone`} className="text-gray-300">
                            Phone Number *
                          </Label>
                          <Input
                            id={`guest-${index}-phone`}
                            value={guest.phone}
                            onChange={(e) => handleGuestChange(index, 'phone', e.target.value)}
                            className="bg-white/10 border-purple-500/50 text-white"
                            required
                            disabled={isLoading}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Terms and Conditions */}
            <div className="space-y-3">
              <div className="flex items-start gap-2">
                <input
                  type="checkbox"
                  id="agree_terms"
                  checked={formData.agree_terms}
                  onChange={(e) => handleInputChange("agree_terms", e.target.checked)}
                  className="mt-1"
                  disabled={isLoading}
                />
                <Label htmlFor="agree_terms" className="text-gray-300 text-sm">
                  I agree to the terms and conditions, privacy policy, and understand that tickets are non-refundable except
                  in case of event cancellation.
                </Label>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                onClick={onClose}
                variant="outline"
                className="flex-1 border-gray-500/50 text-gray-300 hover:bg-gray-500/10 bg-transparent"
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!formData.agree_terms || isLoading || !isTicketAvailable}
                className="flex-1 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white disabled:opacity-50"
              >
                {isLoading ? 'Processing...' : 'Proceed to Payment'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default EventRegistration;

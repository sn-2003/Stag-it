"use client"

import { useState } from "react"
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
    date_of_birth: string;
  };
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
}

const EventRegistration = ({ event, userProfile, onClose, onSubmit }: EventRegistrationProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    full_name: userProfile?.full_name || "",
    email: userProfile?.email || "",
    phone: userProfile?.phone || "",
    date_of_birth: userProfile?.date_of_birth || "",
    emergency_contact: "",
    special_requirements: "",
    selectedTicketType: event.ticketTypes[0]?.id || "",
    quantity: "1",
    guests: [] as GuestInfo[],
    agree_terms: false,
  });

  const handleInputChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleGuestChange = (index: number, field: keyof GuestInfo, value: string) => {
    const updatedGuests = [...formData.guests];
    updatedGuests[index] = { ...updatedGuests[index], [field]: value };
    setFormData(prev => ({ ...prev, guests: updatedGuests }));
  };

  const handleQuantityChange = (newQuantity: string) => {
    const numQuantity = parseInt(newQuantity) || 1;
    
    // Update guests array based on new quantity
    let updatedGuests = [...formData.guests];
    
    if (numQuantity > 1) {
      // Add empty guest objects if needed
      while (updatedGuests.length < numQuantity - 1) {
        updatedGuests.push({ 
          id: Date.now().toString() + Math.random(), 
          full_name: "", 
          email: "", 
          phone: "" 
        });
      }
      // Remove extra guests if quantity decreased
      updatedGuests = updatedGuests.slice(0, Math.max(0, numQuantity - 1));
    } else {
      updatedGuests = [];
    }
    
    setFormData(prev => ({
      ...prev,
      quantity: newQuantity,
      guests: updatedGuests
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      // Validate terms agreement
      if (!formData.agree_terms) {
        throw new Error("You must agree to the terms and conditions");
      }

      // Validate required fields
      if (!formData.full_name || !formData.email || !formData.phone || !formData.date_of_birth) {
        throw new Error("Please fill in all required fields");
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        throw new Error("Please enter a valid email address");
      }

      // Validate phone number format (basic validation)
      const phoneRegex = /^[0-9]{10,}$/;
      if (!phoneRegex.test(formData.phone.replace(/[^0-9]/g, ""))) {
        throw new Error("Please enter a valid phone number");
      }

      // Validate date of birth
      const today = new Date();
      const birthDate = new Date(formData.date_of_birth);
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }

      if (age < event.ageRestriction) {
        throw new Error(`You must be at least ${event.ageRestriction} years old to attend this event`);
      }

      // Validate guest information if quantity > 1
      if (parseInt(formData.quantity) > 1) {
        for (let i = 0; i < formData.guests.length; i++) {
          const guest = formData.guests[i];
          if (!guest.full_name || !guest.email || !guest.phone) {
            throw new Error(`Please fill in all required fields for guest ${i + 1}`);
          }
          if (!emailRegex.test(guest.email)) {
            throw new Error(`Please enter a valid email address for guest ${i + 1}`);
          }
          if (!phoneRegex.test(guest.phone.replace(/[^0-9]/g, ""))) {
            throw new Error(`Please enter a valid phone number for guest ${i + 1}`);
          }
        }
      }

      // Call the parent's onSubmit handler with the form data
      await onSubmit({
        ...formData,
        eventId: event.id,
        ticketTypeId: formData.selectedTicketType,
        quantity: parseInt(formData.quantity) || 1,
      });
    } catch (error: any) {
      setError(error.message || "An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const selectedTicket = event.ticketTypes.find(tt => tt.id === formData.selectedTicketType) || event.ticketTypes[0];
  const quantity = parseInt(formData.quantity) || 1;
  const totalPrice = (selectedTicket?.price || 0) * quantity;
  const isTicketAvailable = !selectedTicket?.maxQuantity || 
    (selectedTicket.soldCount + quantity) <= (selectedTicket.maxQuantity || 0);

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
              
              <div className="space-y-2">
                <Label htmlFor="ticketType" className="text-gray-300">
                  Ticket Type
                </Label>
                <Select
                  value={formData.selectedTicketType}
                  onValueChange={(value) => handleInputChange("selectedTicketType", value)}
                  disabled={isLoading}
                >
                  <SelectTrigger className="bg-white/10 border-purple-500/50 text-white">
                    <SelectValue placeholder="Select a ticket type" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-900 border-purple-500/30">
                    {event.ticketTypes.map((ticketType) => (
                      <SelectItem 
                        key={ticketType.id} 
                        value={ticketType.id}
                        className="hover:bg-purple-900/50"
                      >
                        <div className="flex justify-between w-full">
                          <span>{ticketType.name}</span>
                          <span className="ml-4 text-purple-300">
                            ₹{ticketType.price.toFixed(2)}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedTicket?.description && (
                  <p className="text-sm text-gray-400 mt-1">
                    {selectedTicket.description}
                  </p>
                )}
                {!isTicketAvailable && selectedTicket.maxQuantity !== null && (
                  <p className="text-sm text-red-400 mt-1">
                    Only {selectedTicket.maxQuantity - selectedTicket.soldCount} tickets left!
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantity" className="text-gray-300">
                  Quantity (Including You)
                </Label>
                <Select
                  value={formData.quantity}
                  onValueChange={handleQuantityChange}
                  disabled={isLoading || !isTicketAvailable}
                >
                  <SelectTrigger className="bg-white/10 border-purple-500/50 text-white">
                    <SelectValue placeholder="Select quantity" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-900 border-purple-500/30">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                      <SelectItem 
                        key={num} 
                        value={num.toString()}
                        className="hover:bg-purple-900/50"
                        disabled={selectedTicket?.maxQuantity !== null && selectedTicket?.maxQuantity !== undefined && 
                                 (selectedTicket.soldCount + num) > selectedTicket.maxQuantity}
                      >
                        {num} {num === 1 ? 'Ticket' : 'Tickets'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Price Summary */}
              <div className="bg-white/5 p-4 rounded-lg border border-white/10">
                <div className="flex justify-between text-gray-300 mb-2">
                  <span>{selectedTicket.name} × {quantity}</span>
                  <span>₹{selectedTicket.price.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-lg font-medium text-white pt-2 border-t border-white/10">
                  <span>Total</span>
                  <span>₹{totalPrice.toFixed(2)}</span>
                </div>
              </div>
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
                    disabled={isLoading}
                  />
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
                
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="special_requirements" className="text-gray-300">
                    Special Requirements
                  </Label>
                  <Textarea
                    id="special_requirements"
                    value={formData.special_requirements}
                    onChange={(e) => handleInputChange("special_requirements", e.target.value)}
                    className="bg-white/10 border-purple-500/50 text-white"
                    placeholder="Any dietary restrictions, accessibility needs, etc."
                    rows={3}
                    disabled={isLoading}
                  />
                </div>
              </div>
            </div>

            {/* Guest Information */}
            {quantity > 1 && (
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-white">Guest Information</h3>
                <p className="text-sm text-gray-400">
                  Please provide details for {quantity - 1} guest{quantity > 2 ? 's' : ''}.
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

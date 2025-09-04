"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { X, User, AlertCircle, CheckCircle } from "lucide-react"
import { useRouter } from "next/navigation"
import PaymentModal from "@/components/payments/payment-modal"

interface GuestInfo {
  id: string;
  full_name: string;
  email: string;
  phone: string;
}

interface EventRegistrationProps {
  event: any;
  userProfile: any;
  onClose: () => void;
  onSubmit: (formData: any) => Promise<void>;
}

export default function EventRegistration({ event, userProfile, onClose, onSubmit }: EventRegistrationProps) {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState<"registration" | "payment" | "success">("registration");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  
  // Initialize form data with user profile if available
  const [formData, setFormData] = useState({
    full_name: userProfile?.name || userProfile?.fullName || "",
    email: userProfile?.email || "",
    phone: userProfile?.phone || "",
    date_of_birth: userProfile?.dateOfBirth?.split('T')[0] || "",
    emergency_contact: "",
    special_requirements: "",
    selectedTicketType: event.ticketTypes?.[0]?.id || "",
    quantity: "1",
    guests: [] as GuestInfo[],
    agree_terms: false,
  });

  const handleInputChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      // Validate form data
      if (!formData.full_name || !formData.email || !formData.phone || !formData.date_of_birth) {
        throw new Error("Please fill in all required fields");
      }

      // Call the parent's onSubmit handler with the form data
      await onSubmit(formData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegistrationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      // Validate terms agreement
      if (!formData.agree_terms) {
        throw new Error("Please agree to the terms and conditions");
      }

      // Validate primary attendee
      if (!formData.full_name || !formData.email || !formData.phone || !formData.date_of_birth) {
        throw new Error("Please fill in all required fields");
      }

      // Validate ticket selection
      if (!formData.selectedTicketType) {
        throw new Error("Please select a ticket type");
      }

      // Validate age
      const birthDate = new Date(formData.date_of_birth);
      const today = new Date();
      const age = today.getFullYear() - birthDate.getFullYear();

      if (age < event.ageRestriction) {
        throw new Error(`You must be at least ${event.ageRestriction} years old to register for this event`);
      }

      // Validate guests if quantity > 1
      const quantity = parseInt(formData.quantity) || 1;
      if (quantity > 1) {
        if (formData.guests.length !== quantity - 1) {
          throw new Error("Please fill in all guest information");
        }

        // Validate each guest
        for (const [index, guest] of formData.guests.entries()) {
          if (!guest.full_name || !guest.email || !guest.phone) {
            throw new Error(`Please fill in all required fields for guest ${index + 1}`);
          }
        }
      }

      // Proceed to payment
      setCurrentStep("payment");
    } catch (error: any) {
      setError(error.message || "An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePaymentSuccess = (paymentData: any) => {
    setCurrentStep("success")
    // Redirect to tickets page after a delay
    setTimeout(() => {
      router.push("/dashboard/tickets")
      onClose()
    }, 3000)
  }
  const selectedTicketType = event.ticketTypes?.find((tt: { id: string }) => tt.id === formData.selectedTicketType);
  const quantity = parseInt(formData.quantity) || 1;
  const totalAmount = selectedTicketType ? selectedTicketType.price * quantity : event.ticketPrice * quantity;

  const isTicketTypeAvailable = (ticketType: { maxQuantity?: number | null; soldCount: number }) => {
    if (!ticketType.maxQuantity) return true;
    return (ticketType.soldCount || 0) + quantity <= ticketType.maxQuantity;
  };

  const handleGuestChange = (index: number, field: keyof GuestInfo, value: string) => {
    const updatedGuests = [...formData.guests];
    updatedGuests[index] = { ...updatedGuests[index], [field]: value };
    setFormData({ ...formData, guests: updatedGuests });
  };

  const handleQuantityChange = (newQuantity: string) => {
    const numQuantity = parseInt(newQuantity) || 1;
    
    // Update guests array based on new quantity
    let updatedGuests = [...formData.guests];
    const currentGuests = updatedGuests.length;
    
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
    
    setFormData({
      ...formData,
      quantity: newQuantity,
      guests: updatedGuests
    });
  };

  const renderRegistrationForm = () => (
    <form onSubmit={handleRegistrationSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-lg flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}

      {/* Event Summary */}
      <div className="bg-white/5 rounded-lg p-4 border border-purple-500/20">
        <h3 className="text-white font-semibold mb-2">Event Summary</h3>
        <div className="space-y-1 text-sm text-gray-300">
          <p>
            <strong>Event:</strong> {event.title}
          </p>
          <p>
            <strong>Date:</strong> {new Date(event.eventDate).toLocaleDateString()}
          </p>
          <p>
            <strong>Time:</strong> {event.startTime}
          </p>
          <p>
            <strong>Venue:</strong> {event.club.name}, {event.club.location}
          </p>
          <p>
            <strong>Price:</strong> ₹{selectedTicketType ? selectedTicketType.price : event.ticketPrice}
            {selectedTicketType && ` (${selectedTicketType.name})`}
          </p>
        </div>
      </div>

      {/* Ticket Selection */}
      <div className="space-y-6">
        <div>
          <Label className="block mb-3 font-medium">Ticket Type</Label>
          <div className="space-y-3">
            {event.ticketTypes?.map((ticketType: any) => {
              const isAvailable = isTicketTypeAvailable(ticketType);
              const remaining = ticketType.maxQuantity ? 
                ticketType.maxQuantity - (ticketType.soldCount || 0) : 
                null;
              
              return (
                <div 
                  key={ticketType.id}
                  className={`p-4 border rounded-lg transition-all ${
                    formData.selectedTicketType === ticketType.id 
                      ? 'border-purple-500 bg-purple-500/10' 
                      : 'border-gray-700 hover:border-purple-500/50'
                  } ${!isAvailable ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                  onClick={() => isAvailable && handleInputChange("selectedTicketType", ticketType.id)}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-medium">{ticketType.name}</h4>
                      <p className="text-sm text-gray-400 mt-1">{ticketType.description}</p>
                    </div>
                    <div className="text-right">
                      <div className="font-bold">₹{ticketType.price}</div>
                      {remaining !== null && (
                        <div className="text-xs text-gray-400">
                          {remaining > 0 ? `${remaining} left` : 'Sold out'}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <Label htmlFor="quantity">Number of Tickets</Label>
          <div className="mt-2">
            <Select
              value={formData.quantity}
              onValueChange={handleQuantityChange}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select quantity" />
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4, 5].map((num) => (
                  <SelectItem 
                    key={num} 
                    value={num.toString()}
                    disabled={
                      selectedTicketType && 
                      selectedTicketType.maxQuantity && 
                      num > (selectedTicketType.maxQuantity - (selectedTicketType.soldCount || 0))
                    }
                  >
                    {num} {num === 1 ? 'ticket' : 'tickets'}
                    {selectedTicketType?.maxQuantity && 
                      ` (${selectedTicketType.maxQuantity - (selectedTicketType.soldCount || 0)} available)`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="mt-1 text-sm text-gray-400">
              {quantity === 1 ? 'Just you' : `You + ${quantity - 1} guest${quantity > 2 ? 's' : ''}`}
            </p>
          </div>
        </div>

        {quantity > 1 && (
          <div className="space-y-4 pt-2">
            <h4 className="font-medium">Guest Information</h4>
            <div className="space-y-4">
              {formData.guests.map((guest, index) => (
                <div key={guest.id} className="p-4 bg-gray-900/50 rounded-lg border border-gray-800">
                  <div className="flex justify-between items-center mb-3">
                    <h5 className="font-medium">Guest {index + 1}</h5>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <Label htmlFor={`guest-name-${index}`}>Full Name</Label>
                      <Input
                        id={`guest-name-${index}`}
                        value={guest.full_name}
                        onChange={(e) => handleGuestChange(index, 'full_name', e.target.value)}
                        placeholder="Guest's full name"
                        className="mt-1"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor={`guest-email-${index}`}>Email</Label>
                        <Input
                          id={`guest-email-${index}`}
                          type="email"
                          value={guest.email}
                          onChange={(e) => handleGuestChange(index, 'email', e.target.value)}
                          placeholder="guest@example.com"
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`guest-phone-${index}`}>Phone</Label>
                        <Input
                          id={`guest-phone-${index}`}
                          type="tel"
                          value={guest.phone}
                          onChange={(e) => handleGuestChange(index, 'phone', e.target.value)}
                          placeholder="+91 98765 43210"
                          className="mt-1"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Personal Information */}
      <div className="space-y-4">
        <h3 className="text-white font-semibold flex items-center gap-2">
          <User className="w-4 h-4" />
          Personal Information
        </h3>
        <div className="grid md:grid-cols-2 gap-4">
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
            />
          </div>
        </div>
      </div>

      {/* Terms and Conditions */}
      <div className="space-y-3">
        <div className="flex items-start gap-2">
          <input
            type="checkbox"
            id="agree_terms"
            checked={formData.agree_terms}
            onChange={(e) => handleInputChange("agree_terms", e.target.checked)}
            className="mt-1"
          />
          <Label htmlFor="agree_terms" className="text-gray-300 text-sm">
            I agree to the terms and conditions, privacy policy, and understand that tickets are non-refundable except
            in case of event cancellation.
          </Label>
        </div>
      </div>

      {/* Submit Button */}
      <div className="flex gap-3">
        <Button
          type="button"
          onClick={onClose}
          variant="outline"
          className="flex-1 border-gray-500/50 text-gray-300 hover:bg-gray-500/10 bg-transparent"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={!formData.agree_terms}
          className="flex-1 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white disabled:opacity-50"
        >
          Proceed to Payment
        </Button>
      </div>
    </form>
  )

  const renderSuccessMessage = () => (
    <div className="text-center py-8">
      <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
        <CheckCircle className="w-8 h-8 text-white" />
      </div>
      <h3 className="text-xl font-semibold text-white mb-2">Registration Successful!</h3>
      <p className="text-gray-400 mb-4">Your ticket has been confirmed and sent to your email.</p>
      <p className="text-sm text-gray-500">Redirecting to your tickets...</p>
    </div>
  )

  return (
    <>
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <Card className="bg-white/10 border-purple-500/30 backdrop-blur-md max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-white">
              {currentStep === "registration" && `Register for ${event.title}`}
              {currentStep === "success" && "Registration Complete"}
            </CardTitle>
            {currentStep !== "payment" && (
              <Button variant="ghost" size="sm" onClick={onClose} className="text-gray-400 hover:text-white">
                <X className="w-4 h-4" />
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {currentStep === "registration" && renderRegistrationForm()}
            {currentStep === "success" && renderSuccessMessage()}
          </CardContent>
        </Card>
      </div>

      {/* Payment Modal */}
      {currentStep === "payment" && (
        <PaymentModal
          event={event}
          userProfile={{ ...userProfile, ...formData }}
          amount={totalAmount}
          ticketType={event.ticketTypes?.find((tt: { id: string }) => tt.id === formData.selectedTicketType)}
          quantity={parseInt(formData.quantity)}
          onSuccess={handlePaymentSuccess}
          onClose={() => setCurrentStep("registration")}
        />
      )}
    </>
  )
}

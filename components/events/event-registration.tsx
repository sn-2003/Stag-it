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

interface EventRegistrationProps {
  event: any
  userProfile: any
  onClose: () => void
}

export default function EventRegistration({ event, userProfile, onClose }: EventRegistrationProps) {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState<"registration" | "payment" | "success">("registration")
  const [error, setError] = useState("")
  const [formData, setFormData] = useState({
    full_name: userProfile?.full_name || "",
    email: userProfile?.email || "",
    phone: userProfile?.phone || "",
    date_of_birth: userProfile?.date_of_birth || "",
    emergency_contact: "",
    special_requirements: "",
    selectedTicketType: "",
    quantity: "1",
    agree_terms: false,
  })

  const handleInputChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleRegistrationSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (!formData.agree_terms) {
      setError("Please agree to the terms and conditions")
      return
    }

    // Validate required fields
    if (!formData.full_name || !formData.email || !formData.phone || !formData.date_of_birth || !formData.selectedTicketType) {
      setError("Please fill in all required fields")
      return
    }

    // Validate age
    const birthDate = new Date(formData.date_of_birth)
    const today = new Date()
    const age = today.getFullYear() - birthDate.getFullYear()

    if (age < event.ageRestriction) {
      setError(`You must be at least ${event.ageRestriction} years old to register for this event`)
      return
    }

    // Proceed to payment
    setCurrentStep("payment")
  }

  const handlePaymentSuccess = (paymentData: any) => {
    setCurrentStep("success")
    // Redirect to tickets page after a delay
    setTimeout(() => {
      router.push("/dashboard/tickets")
      onClose()
    }, 3000)
  }
  const selectedTicketType = event.ticketTypes?.find((tt: { id: string }) => tt.id === formData.selectedTicketType)
  const totalAmount = selectedTicketType ? selectedTicketType.price * parseInt(formData.quantity) : event.ticketPrice

  const isTicketTypeAvailable = (ticketType: { maxQuantity?: number; soldCount: number }) => {
    if (!ticketType.maxQuantity) return true
    return (ticketType.soldCount || 0) + parseInt(formData.quantity) <= ticketType.maxQuantity
  }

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
            <strong>Price:</strong> ₹{event.ticketPrice}
          </p>
        </div>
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

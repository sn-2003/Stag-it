"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Building2, Mail, Phone, MapPin, FileText, Loader2 } from "lucide-react"

export function ClubRegistrationForm() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [step, setStep] = useState(1)
  const [formData, setFormData] = useState({
    // Account details
    email: "",
    password: "",
    confirmPassword: "",
    
    // Club details
    name: "",
    description: "",
    location: "",
    address: "",
    mapLink: "",
    phone: "",
    websiteUrl: "",
    instagramHandle: "",
    capacity: "",
    licenseNumber: "",
    
    // Terms
    agreeTerms: false,
    agreePrivacy: false,
  })

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const validateStep1 = () => {
    if (!formData.email || !formData.password || !formData.confirmPassword) {
      setError("Please fill in all required fields")
      return false
    }
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match")
      return false
    }
    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters")
      return false
    }
    return true
  }

  const validateStep2 = () => {
    if (!formData.name || !formData.location || !formData.address || !formData.phone) {
      setError("Please fill in all required fields")
      return false
    }
    
    // Phone number validation (E.164 format)
    const phoneRegex = /^\+?[1-9]\d{1,14}$/; // E.164 format
    if (!phoneRegex.test(formData.phone)) {
      setError("Please provide a valid phone number with country code (e.g., +911234567890)")
      return false
    }
    
    if (!formData.agreeTerms || !formData.agreePrivacy) {
      setError("Please agree to the terms and privacy policy")
      return false
    }
    return true
  }

  const handleNext = () => {
    setError("")
    if (step === 1 && validateStep1()) {
      setStep(2)
    }
  }

  const handleBack = () => {
    setStep(1)
    setError("")
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    
    if (!validateStep2()) return

    setIsLoading(true)

    try {
      const response = await fetch("/api/club/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          clubData: {
            name: formData.name,
            description: formData.description,
            location: formData.location,
            address: formData.address,
            mapLink: formData.mapLink,
            phone: formData.phone,
            websiteUrl: formData.websiteUrl,
            instagramHandle: formData.instagramHandle,
            capacity: formData.capacity ? parseInt(formData.capacity) : null,
            licenseNumber: formData.licenseNumber,
          }
        }),
      })

      const data = await response.json()

      if (response.ok) {
        router.push("/club/dashboard")
      } else {
        const errorMessage = data.error || "Registration failed"
        const errorDetails = data.details ? `\nDetails: ${data.details}` : ""
        setError(errorMessage + errorDetails)
        console.error("Registration error:", data)
      }
    } catch (error) {
      setError("An unexpected error occurred")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="bg-white/10 border-blue-500/30 backdrop-blur-md max-w-2xl mx-auto">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
          Register Your Club
        </CardTitle>
        <p className="text-gray-400">Step {step} of 2</p>
      </CardHeader>
      
      <CardContent>
        {error && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {step === 1 ? (
            // Step 1: Account Setup
            <div className="space-y-6">
              <div className="text-center mb-6">
                <h3 className="text-xl font-semibold text-white mb-2">Account Setup</h3>
                <p className="text-gray-400">Create your club owner account</p>
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="email" className="text-gray-300">Email Address *</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleInputChange("email", e.target.value)}
                      className="pl-10 bg-white/10 border-blue-500/50 text-white focus:ring-blue-500 focus:border-blue-500"
                      placeholder="club@example.com"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="password" className="text-gray-300">Password *</Label>
                  <Input
                    id="password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => handleInputChange("password", e.target.value)}
                    className="bg-white/10 border-blue-500/50 text-white focus:ring-blue-500 focus:border-blue-500"
                    placeholder="••••••••"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="confirmPassword" className="text-gray-300">Confirm Password *</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={formData.confirmPassword}
                    onChange={(e) => handleInputChange("confirmPassword", e.target.value)}
                    className="bg-white/10 border-blue-500/50 text-white focus:ring-blue-500 focus:border-blue-500"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>

              <Button
                type="button"
                onClick={handleNext}
                className="w-full bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700"
              >
                Next Step
              </Button>
            </div>
          ) : (
            // Step 2: Club Details
            <div className="space-y-6">
              <div className="text-center mb-6">
                <h3 className="text-xl font-semibold text-white mb-2">Club Information</h3>
                <p className="text-gray-400">Tell us about your club</p>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name" className="text-gray-300">Club Name *</Label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => handleInputChange("name", e.target.value)}
                      className="pl-10 bg-white/10 border-blue-500/50 text-white focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Your Club Name"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="phone" className="text-gray-300">Phone Number *</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      id="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => handleInputChange("phone", e.target.value)}
                      className="pl-10 bg-white/10 border-blue-500/50 text-white focus:ring-blue-500 focus:border-blue-500"
                      placeholder="+911234567890"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="location" className="text-gray-300">City/Location *</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      id="location"
                      value={formData.location}
                      onChange={(e) => handleInputChange("location", e.target.value)}
                      className="pl-10 bg-white/10 border-blue-500/50 text-white focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Mumbai, Delhi, etc."
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="capacity" className="text-gray-300">Capacity</Label>
                  <Input
                    id="capacity"
                    type="number"
                    value={formData.capacity}
                    onChange={(e) => handleInputChange("capacity", e.target.value)}
                    className="bg-white/10 border-blue-500/50 text-white focus:ring-blue-500 focus:border-blue-500"
                    placeholder="500"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="address" className="text-gray-300">Full Address *</Label>
                <Textarea
                  id="address"
                  value={formData.address}
                  onChange={(e) => handleInputChange("address", e.target.value)}
                  className="bg-white/10 border-blue-500/50 text-white focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Complete address with landmarks"
                  rows={2}
                  required
                />
              </div>

              <div>
                <Label htmlFor="description" className="text-gray-300">Club Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange("description", e.target.value)}
                  className="bg-white/10 border-blue-500/50 text-white focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Describe your club, atmosphere, music style, etc."
                  rows={3}
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="websiteUrl" className="text-gray-300">Website URL</Label>
                  <Input
                    id="websiteUrl"
                    value={formData.websiteUrl}
                    onChange={(e) => handleInputChange("websiteUrl", e.target.value)}
                    className="bg-white/10 border-blue-500/50 text-white focus:ring-blue-500 focus:border-blue-500"
                    placeholder="https://yourclub.com"
                  />
                </div>

                <div>
                  <Label htmlFor="instagramHandle" className="text-gray-300">Instagram Handle</Label>
                  <Input
                    id="instagramHandle"
                    value={formData.instagramHandle}
                    onChange={(e) => handleInputChange("instagramHandle", e.target.value)}
                    className="bg-white/10 border-blue-500/50 text-white focus:ring-blue-500 focus:border-blue-500"
                    placeholder="@yourclub"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="licenseNumber" className="text-gray-300">License Number</Label>
                <div className="relative">
                  <FileText className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    id="licenseNumber"
                    value={formData.licenseNumber}
                    onChange={(e) => handleInputChange("licenseNumber", e.target.value)}
                    className="pl-10 bg-white/10 border-blue-500/50 text-white focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Business/Liquor License Number"
                  />
                </div>
              </div>

              {/* Terms and Conditions */}
              <div className="space-y-3">
                <div className="flex items-start gap-2">
                  <Checkbox
                    id="agreeTerms"
                    checked={formData.agreeTerms}
                    onCheckedChange={(checked) => handleInputChange("agreeTerms", checked)}
                    className="mt-1"
                  />
                  <Label htmlFor="agreeTerms" className="text-gray-300 text-sm">
                    I agree to the <a href="#" className="text-blue-400 hover:text-blue-300 hover:underline">Terms of Service</a> and understand that my club will be reviewed before approval.
                  </Label>
                </div>

                <div className="flex items-start gap-2">
                  <Checkbox
                    id="agreePrivacy"
                    checked={formData.agreePrivacy}
                    onCheckedChange={(checked) => handleInputChange("agreePrivacy", checked)}
                    className="mt-1"
                  />
                  <Label htmlFor="agreePrivacy" className="text-gray-300 text-sm">
                    I agree to the <a href="#" className="text-blue-400 hover:text-blue-300 hover:underline">Privacy Policy</a> and consent to data processing.
                  </Label>
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  type="button"
                  onClick={handleBack}
                  variant="outline"
                  className="flex-1 border-gray-500/50 text-gray-300 hover:bg-gray-500/10 bg-transparent"
                >
                  Back
                </Button>
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Registering...
                    </>
                  ) : (
                    "Register Club"
                  )}
                </Button>
              </div>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  )
}

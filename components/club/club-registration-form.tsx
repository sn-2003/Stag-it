"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export function ClubRegistrationForm() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    name: "",
    description: "",
    address: "",
    city: "",
    phone: "",
    capacity: "",
    website: "",
    licenseNumber: "",
  })
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      if (formData.password !== formData.confirmPassword) {
        throw new Error("Passwords do not match")
      }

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
            address: formData.address,
            location: formData.city,
            phone: formData.phone,
            email: formData.email,
            capacity: parseInt(formData.capacity),
            websiteUrl: formData.website,
            licenseNumber: formData.licenseNumber,
          },
        }),
      })

      const data = await response.json()

      if (response.ok) {
        router.push("/club/login")
      } else {
        throw new Error(data.error || "Registration failed")
      }
    } catch (error) {
      console.error("Registration error:", error)
      setError(error instanceof Error ? error.message : "Registration failed. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }))
  }
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            full_name: formData.name,
          },
        },
      })

      if (authError) throw authError
      if (!authData.user) throw new Error("Failed to create user account")

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      })

      if (signInError) throw signInError

      const { error: clubError } = await supabase.from("clubs").insert({
        name: formData.name,
        description: formData.description,
        address: formData.address,
        location: formData.location,
        phone: formData.phone,
        email: formData.email,
        capacity: Number.parseInt(formData.capacity),
        website_url: formData.website,
        owner_id: authData.user.id,
        verification_status: "pending",
      })

      if (clubError) throw clubError

      router.push("/club")
    } catch (error) {
      console.error("Registration error:", error)
      alert(error instanceof Error ? error.message : "Registration failed. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }))
  }

  return (
    <Card className="bg-gray-900/50 border-gray-800">
      <CardHeader>
        <CardTitle className="text-2xl text-center bg-gradient-to-r from-pink-500 to-purple-600 bg-clip-text text-transparent">
          Club Registration
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <div className="space-y-4 p-4 bg-gray-800/30 rounded-lg border border-gray-700">
            <h3 className="text-lg font-semibold text-gray-200">Account Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-gray-200 font-medium">
                  Email *
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-400"
                  placeholder="your@email.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-gray-200 font-medium">
                  Password *
                </Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  minLength={6}
                  className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-400"
                  placeholder="Minimum 6 characters"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-gray-200 font-medium">
                Confirm Password *
              </Label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                minLength={6}
                className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-400"
                placeholder="Confirm your password"
              />
            </div>
          </div>

          <div className="space-y-4 p-4 bg-gray-800/30 rounded-lg border border-gray-700">
            <h3 className="text-lg font-semibold text-gray-200">Club Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-gray-200 font-medium">
                  Club Name *
                </Label>
                <Input
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-400"
                  placeholder="Enter club name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="capacity" className="text-gray-200 font-medium">
                  Capacity *
                </Label>
                <Input
                  id="capacity"
                  name="capacity"
                  type="number"
                  value={formData.capacity}
                  onChange={handleChange}
                  required
                  className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-400"
                  placeholder="Maximum capacity"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description" className="text-gray-200 font-medium">
                Description *
              </Label>
              <Textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                required
                rows={3}
                className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-400"
                placeholder="Describe your club..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="address" className="text-gray-200 font-medium">
                  Address *
                </Label>
                <Input
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  required
                  className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-400"
                  placeholder="Club address"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="city" className="text-gray-200 font-medium">
                  City *
                </Label>
                <Input
                  id="city"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  required
                  className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-400"
                  placeholder="City"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone" className="text-gray-200 font-medium">
                  Phone *
                </Label>
                <Input
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-400"
                  placeholder="Contact number"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="website" className="text-gray-200 font-medium">
                  Website (Optional)
                </Label>
                <Input
                  id="website"
                  name="website"
                  value={formData.website}
                  onChange={handleChange}
                  className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-400"
                  placeholder="https://yourclub.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="licenseNumber" className="text-gray-200 font-medium">
                  License Number *
                </Label>
                <Input
                  id="licenseNumber"
                  name="licenseNumber"
                  value={formData.licenseNumber}
                  onChange={handleChange}
                  required
                  className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-400"
                  placeholder="Club license number"
                />
              </div>
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700"
          >
            {loading ? "Registering..." : "Register Club"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

"use client"

import { useState, useEffect } from "react"

const LOCATION_STORAGE_KEY = "stag-it-selected-location"

export function useLocation() {
  const [selectedLocation, setSelectedLocation] = useState<string>("")
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Load saved location from localStorage
    const savedLocation = localStorage.getItem(LOCATION_STORAGE_KEY)
    if (savedLocation) {
      setSelectedLocation(savedLocation)
    } else {
      // Try to detect user's location
      detectUserLocation()
    }
    setIsLoading(false)
  }, [])

  const detectUserLocation = async () => {
    try {
      // Try to get user's location using geolocation API
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            try {
              // Use reverse geocoding to get city name
              // For now, we'll set a default location
              setSelectedLocation("Delhi")
              localStorage.setItem(LOCATION_STORAGE_KEY, "Delhi")
            } catch (error) {
              console.error("Error getting location:", error)
              setSelectedLocation("Delhi") // Default fallback
            }
          },
          (error) => {
            console.error("Geolocation error:", error)
            setSelectedLocation("Delhi") // Default fallback
          }
        )
      } else {
        setSelectedLocation("Delhi") // Default fallback
      }
    } catch (error) {
      console.error("Location detection error:", error)
      setSelectedLocation("Delhi") // Default fallback
    }
  }

  const updateLocation = (location: string) => {
    setSelectedLocation(location)
    localStorage.setItem(LOCATION_STORAGE_KEY, location)
  }

  return {
    selectedLocation,
    updateLocation,
    isLoading
  }
}
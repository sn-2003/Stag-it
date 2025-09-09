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
              // For now, we'll set to All Locations by default
              setSelectedLocation("")
              localStorage.setItem(LOCATION_STORAGE_KEY, "")
            } catch (error) {
              console.error("Error getting location:", error)
              setSelectedLocation("") // Default to All Locations
            }
          },
          (error) => {
            console.error("Geolocation error:", error)
            setSelectedLocation("") // Default to All Locations
          }
        )
      } else {
        setSelectedLocation("") // Default to All Locations
      }
    } catch (error) {
      console.error("Location detection error:", error)
      setSelectedLocation("") // Default to All Locations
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
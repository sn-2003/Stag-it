"use client"

import { useState, useEffect } from "react"

interface AdministrativeInfo {
  order: number;
  adminLevel: number;
  name: string;
  description: string;
  isoName?: string;
  isoCode?: string;
  wikidataId?: string;
}

const LOCATION_STORAGE_KEY = "stag-it-selected-location"
const SUPPORTED_CITIES = ["Jaipur", "Raipur", "Bhilai"]; // Add your supported cities here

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
    setIsLoading(true);
    if (!navigator.geolocation) {
      console.error("Geolocation is not supported by this browser.");
      setSelectedLocation(""); // Default to All Locations
      setIsLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`);
          const data = await response.json();
          let detectedCity = "";
          if (data.localityInfo && data.localityInfo.administrative) {
            // Find a parent administrative area that matches one of our supported cities
            for (const admin of data.localityInfo.administrative) {
              const adminName = admin.name.toLowerCase();
              const matchedCity = SUPPORTED_CITIES.find(supported => adminName.includes(supported.toLowerCase()));
              if (matchedCity) {
                detectedCity = matchedCity; // e.g., 'Jaipur' from 'Jaipur district'
                break;
              }
            }
          }

          // If no match was found in the hierarchy, check the main city/locality fields as a fallback
          if (!detectedCity) {
            const mainLocality = (data.city || data.locality || "").toLowerCase();
            const matchedCity = SUPPORTED_CITIES.find(supported => mainLocality.includes(supported.toLowerCase()));
            if (matchedCity) {
              detectedCity = matchedCity;
            }
          }

          updateLocation(detectedCity);
        } catch (error) {
          console.error("Error fetching city from coordinates:", error);
          updateLocation(""); // Default to All Locations on error
        }
      },
      (error) => {
        console.error("Geolocation error:", error);
        updateLocation(""); // Default to All Locations on error
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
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
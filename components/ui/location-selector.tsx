"use client"

import * as React from "react"
import { Check, ChevronsUpDown, MapPin } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { CITIES_ALPHABETICAL, POPULAR_CITIES, type CityCoordinates } from "@/lib/cities"

interface LocationSelectorProps {
  value: string
  onValueChange: (value: string) => void
  className?: string
  showAllOption?: boolean
  // Legacy props for backward compatibility
  selectedLocation?: string
  onLocationChange?: (location: string) => void
}

export function LocationSelector({
  value: propValue,
  onValueChange: propOnValueChange,
  className,
  showAllOption = false,
  // Legacy props
  selectedLocation,
  onLocationChange,
}: LocationSelectorProps) {
  const [open, setOpen] = React.useState(false)
  
  // Support both new and legacy prop names
  const value = propValue ?? selectedLocation ?? ""
  const onValueChange = propOnValueChange ?? onLocationChange ?? (() => {})

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "w-full justify-between text-white hover:bg-white/10 backdrop-blur-sm transition-all duration-300",
            className
          )}
        >
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-purple-400" />
            <span className="truncate">
              {value
                ? showAllOption && value === "all"
                  ? "All Cities"
                  : CITIES_ALPHABETICAL.find((city: CityCoordinates) => city.name === value)?.name || value
                : "Select city..."}
            </span>
          </div>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0 bg-black/90 border-white/20 backdrop-blur-xl">
        <Command className="bg-transparent">
          <CommandInput placeholder="Search city..." className="text-white" />
          <CommandList>
            <CommandEmpty>No city found.</CommandEmpty>
            
            {showAllOption && (
              <CommandGroup heading="Filter">
                <CommandItem
                  value="all"
                  onSelect={(currentValue: string) => {
                    onValueChange(currentValue === "all" ? "" : currentValue)
                    setOpen(false)
                  }}
                  className="text-gray-300 hover:bg-white/10 hover:text-white"
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === "" || value === "all" ? "opacity-100" : "opacity-0"
                    )}
                  />
                  All Cities
                </CommandItem>
              </CommandGroup>
            )}

            <CommandGroup heading="Popular Cities">
              {POPULAR_CITIES.map((city: string) => (
                <CommandItem
                  key={city}
                  value={city}
                  onSelect={(currentValue: string) => {
                    onValueChange(currentValue === value ? "" : currentValue)
                    setOpen(false)
                  }}
                  className="text-gray-300 hover:bg-white/10 hover:text-white"
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === city ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {city}
                </CommandItem>
              ))}
            </CommandGroup>
            
            <CommandGroup heading="All Cities">
              {CITIES_ALPHABETICAL.map((city: CityCoordinates) => (
                <CommandItem
                  key={city.name}
                  value={city.name}
                  onSelect={(currentValue: string) => {
                    onValueChange(currentValue === value ? "" : currentValue)
                    setOpen(false)
                  }}
                  className="text-gray-300 hover:bg-white/10 hover:text-white"
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === city.name ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {city.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

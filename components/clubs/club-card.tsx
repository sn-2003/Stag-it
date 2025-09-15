"use client"

import { memo } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MapPin, Users, Star, Calendar, Music } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

interface Club {
  id: string
  name: string
  description: string | null
  location: string
  address: string
  phone: string | null
  email: string | null
  websiteUrl: string | null
  instagramHandle: string | null
  logoUrl: string | null
  coverImageUrl: string | null
  musicGenres: string[]
  isVerified: boolean
  capacity: number | null
  createdAt: Date
  _count: {
    events: number
  }
}

interface ClubCardProps {
  club: Club
  viewMode: "grid" | "list"
}

const ClubCard = memo(({ club, viewMode }: ClubCardProps) => {
  return (
    <Card
      className={`group bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden hover:bg-black/60 transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/25 ${
        viewMode === "list" ? "flex flex-row" : ""
      }`}
    >
      <div className={`relative bg-gradient-to-br from-purple-500/20 to-pink-500/20 overflow-hidden ${
        viewMode === "list" ? "w-48 h-32 flex-shrink-0" : "h-48"
      }`}>
        {club.coverImageUrl ? (
          <Image
            src={club.coverImageUrl}
            alt={club.name}
            fill
            className="object-cover group-hover:scale-110 transition-transform duration-700"
            sizes={viewMode === "list" ? "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw" : "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"}
            priority={false}
            loading="lazy"
          />
        ) : (
          <div className="flex items-center justify-center h-full">
            <Users className="w-16 h-16 text-purple-400/50" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        
        {club.isVerified && (
          <div className="absolute top-4 right-4">
            <div className="bg-green-500 rounded-full p-2 shadow-lg">
              <Star className="w-4 h-4 text-white" />
            </div>
          </div>
        )}

        <div className="absolute bottom-4 left-4 flex items-center gap-2">
          {club.logoUrl ? (
            <Image
              src={club.logoUrl}
              alt={club.name}
              width={32}
              height={32}
              className="rounded-full border-2 border-white/20"
              sizes="32px"
              loading="lazy"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-purple-500/20 border-2 border-white/20 flex items-center justify-center">
              <Star className="w-4 h-4 text-white" />
            </div>
          )}
        </div>
      </div>

      <CardContent className="p-6 flex-1">
        <h3 className={`font-semibold text-white mb-2 group-hover:text-purple-300 transition-colors duration-300 line-clamp-2 ${
          viewMode === "list" ? "text-lg" : "text-xl"
        }`}>
          {club.name}
        </h3>

        <div className="flex items-center gap-2 text-gray-400 mb-3">
          <MapPin className="w-4 h-4 flex-shrink-0" />
          <span className="truncate text-sm">{club.location}</span>
        </div>

        {club.description && (
          <p className="text-gray-400 text-sm mb-3 line-clamp-2">
            {club.description}
          </p>
        )}

        {club.musicGenres && club.musicGenres.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-4">
            {club.musicGenres.slice(0, viewMode === "list" ? 2 : 3).map((genre) => (
              <Badge
                key={genre}
                variant="secondary"
                className="bg-purple-600/20 text-purple-300 border-purple-500/30 rounded-full text-xs"
              >
                {genre}
              </Badge>
            ))}
            {club.musicGenres.length > (viewMode === "list" ? 2 : 3) && (
              <Badge
                variant="secondary"
                className="bg-gray-600/20 text-gray-300 border-gray-500/30 rounded-full text-xs"
              >
                +{club.musicGenres.length - (viewMode === "list" ? 2 : 3)}
              </Badge>
            )}
          </div>
        )}

        <div className="flex items-center justify-between text-sm text-gray-400 mb-4">
          <div className="flex items-center gap-1">
            <Calendar className="w-4 h-4" />
            <span>{club._count.events} event{club._count.events !== 1 ? "s" : ""}</span>
          </div>
          {club.capacity && (
            <div className="flex items-center gap-1">
              <Users className="w-4 h-4" />
              <span>{club.capacity} capacity</span>
            </div>
          )}
        </div>

        <Link href={`/club/${club.id}`}>
          <Button
            className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-xl transition-all duration-300 hover:scale-105"
            size="sm"
          >
            View Club
          </Button>
        </Link>
      </CardContent>
    </Card>
  )
})

ClubCard.displayName = "ClubCard"

export default ClubCard

"use client"

import { useState, useEffect, useCallback } from "react"
import { useLocation } from "@/hooks/use-location"
import { useSwipeable } from "react-swipeable"
import { motion, AnimatePresence } from "framer-motion"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { type Session } from "next-auth"
import { useRouter } from "next/navigation"
import { 
  Heart, 
  X, 
  MapPin, 
  Calendar, 
  Users, 
  MessageCircle,
  Settings,
  Plus,
  Filter,
  Clock,
  Star,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  UserCircle
} from "lucide-react"
import Image from "next/image"
import { StagRequestForm } from "./stag-request-form"
import { StagSettings } from "./stag-settings"
import { StagFilters } from "./stag-filters"
import { StagChat } from "./stag-chat"
import { StagMyRequests } from "./stag-my-requests"
import { StagStatsCard } from "./stag-stats-card"
import { ProfileModal } from './profile-modal'
import { toast } from "sonner"

interface StagRequest {
  id: string
  note?: string
  location?: string
  userAge?: number
  createdAt: string
  expiresAt: string
  user: {
    id: string
    name: string
    image?: string
    dateOfBirth?: string
    bio?: string
    characteristics?: Record<string, any> | null
    prompts?: Record<string, any> | null
    preferences?: {
      preferredMusicGenres?: string[]
      preferredEventTypes?: string[]
    }
    photos?: Array<{
      id: string
      url: string
      order: number
    }>
  }
  preferredClub?: {
    id: string
    name: string
    location: string
  }
  preferredEvent?: {
    id: string
    title: string
    eventDate: string
    club?: {
      id: string
      name: string
      location: string
    }
  }
}

interface StagMatch {
  id: string
  status: string
  matchedAt: string
  girl: {
    id: string
    name: string
    image?: string
  }
  boy: {
    id: string
    name: string
    image?: string
  }
  request: {
    note?: string
    preferredClub?: {
      id: string
      name: string
      location: string
    }
  }
  chats: Array<{
    message: string
    createdAt: string
    senderId: string
  }>
}

interface UserSettings {
  isMatchmakingEnabled: boolean
  minAge: number
  maxAge: number
  hideFullName: boolean
  hideContact: boolean
  hideLocation: boolean
  allowedClubIds: string[]
  blockedUserIds: string[]
}

interface StagMatchmakingProps {
  session: Session
}

// Helper function to get first letter of name
const getInitial = (name: string) => {
  return name.charAt(0).toUpperCase()
}

const variants = {
  enter: (direction: number) => {
    return {
      x: direction > 0 ? 1000 : -1000,
      opacity: 0
    };
  },
  center: {
    zIndex: 1,
    x: 0,
    opacity: 1
  },
  exit: (direction: number) => {
    return {
      zIndex: 0,
      x: direction < 0 ? 1000 : -1000,
      opacity: 0
    };
  }
};

const swipeConfidenceThreshold = 10000;
const swipePower = (offset: number, velocity: number) => {
  return Math.abs(offset) * velocity;
};


function EnhancedProfileCard({ request, onSwipe }: { 
  request: StagRequest, 
  onSwipe: (requestId: string, action: 'accept' | 'reject') => void 
}) {
  const photos = request.user.photos || []
  const hasPhotos = photos.length > 0
  
  const [[page, direction], setPage] = useState([0, 0]);
  const imageIndex = hasPhotos ? (page % photos.length + photos.length) % photos.length : 0;
  const currentPhoto = hasPhotos ? photos[imageIndex] : null;

  const paginate = (newDirection: number) => {
    setPage([page + newDirection, newDirection]);
  };

  const handleNextPhoto = () => paginate(1);
  const handlePrevPhoto = () => paginate(-1);

  const swipeHandlers = useSwipeable({
    onSwipedLeft: () => handleNextPhoto(),
    onSwipedRight: () => handlePrevPhoto(),
    preventScrollOnSwipe: true,
    trackMouse: true
  });
  
  return (
    <div className="relative w-full max-w-4xl mx-auto">
      {/* Mobile: Single scrollable container */}
      <div className="md:hidden max-h-[80vh] overflow-y-auto mobile-scroll">
        <style jsx>{`
          .mobile-scroll {
            -webkit-overflow-scrolling: touch;
            scrollbar-width: thin;
            scrollbar-color: rgba(255, 255, 255, 0.3) transparent;
          }
          .mobile-scroll::-webkit-scrollbar {
            width: 6px;
          }
          .mobile-scroll::-webkit-scrollbar-track {
            background: transparent;
          }
          .mobile-scroll::-webkit-scrollbar-thumb {
            background-color: rgba(255, 255, 255, 0.3);
            border-radius: 3px;
          }
        `}</style>
        <div className="space-y-6">
          {/* Photo Section */}
          <div {...swipeHandlers} className="relative h-96 rounded-2xl overflow-hidden bg-gradient-to-br from-pink-500/20 to-purple-500/20 cursor-grab active:cursor-grabbing">
            <AnimatePresence initial={false} custom={direction}>
              {currentPhoto ? (
                <motion.div
                  key={page}
                  className="w-full h-full absolute"
                  custom={direction}
                  variants={variants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ x: { type: "spring", stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }}
                  drag="x"
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={1}
                  onDragEnd={(e, { offset, velocity }) => {
                    const swipe = swipePower(offset.x, velocity.x);
                    if (swipe < -swipeConfidenceThreshold) {
                      paginate(1);
                    } else if (swipe > swipeConfidenceThreshold) {
                      paginate(-1);
                    }
                  }}
                >
                  <Image
                    src={currentPhoto.url}
                    alt={`${request.user.name}'s photo`}
                    fill
                    className="object-cover"
                    priority
                  />
                </motion.div>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <UserCircle className="w-32 h-32 text-white/50" />
                </div>
              )}
            </AnimatePresence>
            
            {/* Photo Navigation */}
            {hasPhotos && photos.length > 1 && (
              <>
                <div className="absolute top-2 left-2 bg-black/50 backdrop-blur-sm rounded-full px-2 py-1 text-white text-xs z-10">
                  {imageIndex + 1} / {photos.length}
                </div>
                <button
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); handlePrevPhoto(); }}
                  className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 backdrop-blur-sm rounded-full p-2 text-white hover:bg-black/70 transition-colors z-10"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleNextPhoto(); }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 backdrop-blur-sm rounded-full p-2 text-white hover:bg-black/70 transition-colors z-10"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1 z-10">
                  {photos.map((_, index) => (
                    <motion.div
                      key={index}
                      className={`w-2 h-2 rounded-full transition-colors ${
                        index === imageIndex ? 'bg-white' : 'bg-white/50'
                      }`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.2 }}
                    />
                  ))}
                </div>
              </>
            )}
            
            {/* Basic Info Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent z-10" />
            <div className="absolute bottom-0 left-0 right-0 p-6 z-20">
              <h2 className="text-3xl font-bold text-white mb-2">
                {getInitial(request.user.name.split(' ')[0])}, {request.userAge}
              </h2>
              <div className="flex items-center gap-3 text-white/90 mb-2">
                <MapPin className="w-4 h-4" />
                <span>{request.location || 'Location not specified'}</span>
              </div>
              <div className="flex items-center gap-4 flex-wrap">
                {request.preferredEvent && (
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-purple-400" />
                    <span className="text-purple-300 text-sm">
                      {request.preferredEvent.title}
                    </span>
                  </div>
                )}
                {request.preferredClub && (
                  <div className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-yellow-400" />
                    <span className="text-yellow-300 text-sm">
                      Prefers {request.preferredClub.name}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {/* Detailed Info Section */}
          <div className="space-y-4 pb-4">
            {request.user.bio && (
              <div>
                <h3 className="text-white font-semibold mb-2">About</h3>
                <p className="text-gray-300 text-sm">{request.user.bio}</p>
              </div>
            )}
            
            {request.user.characteristics && (request.user.characteristics.height || (request.user.characteristics.lookingFor && Array.isArray(request.user.characteristics.lookingFor) && request.user.characteristics.lookingFor.length > 0)) && (
              <div>
                <h3 className="text-white font-semibold mb-2">Characteristics</h3>
                <div className="flex flex-wrap gap-1">
                  {request.user.characteristics.height && (
                    <Badge variant="secondary" className="bg-pink-500/20 text-pink-300 border-pink-500/30 px-2 py-0.5">
                      {request.user.characteristics.height}
                    </Badge>
                  )}
                  {request.user.characteristics.lookingFor && Array.isArray(request.user.characteristics.lookingFor) && request.user.characteristics.lookingFor.map((characteristic, index) => (
                    <Badge key={index} variant="secondary" className="bg-pink-500/20 text-pink-300 border-pink-500/30 px-2 py-0.5">
                      {characteristic}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            
            {request.user?.preferences && (request.user.preferences.preferredMusicGenres?.length || request.user.preferences.preferredEventTypes?.length) && (
              <div>
                <h3 className="text-white font-semibold mb-2">Vibe</h3>
                <div className="flex flex-wrap gap-2">
                  {request.user?.preferences?.preferredMusicGenres?.map((genre: string, index: number) => (
                    <Badge key={`music-${index}`} variant="secondary" className="bg-purple-500/20 text-purple-300 border-purple-500/30 px-2 py-0.5">
                      {genre}
                    </Badge>
                  ))}
                  {request.user?.preferences?.preferredEventTypes?.map((eventType: string, index: number) => (
                    <Badge key={`event-${index}`} variant="secondary" className="bg-blue-500/20 text-blue-300 border-blue-500/30 px-2 py-0.5">
                      {eventType}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            
            {request.user.prompts && Object.keys(request.user.prompts).length > 0 && (
              <div>
                <h3 className="text-white font-semibold mb-2">Prompts</h3>
                <div className="space-y-3">
                  {Object.entries(request.user.prompts).map(([key, value]) => {
                    // Map prompt keys to actual question text
                    const getPromptQuestion = (promptKey: string) => {
                      switch (promptKey) {
                        case 'prompt1':
                          return "I'm looking for someone who...";
                        case 'prompt2':
                          return "My ideal event partner would...";
                        case 'prompt3':
                          return "When it comes to events, I'm all about...";
                        case 'prompt4':
                          return "My perfect weekend plan involves...";
                        case 'prompt5':
                          return "Dealbreaker for me is someone who...";
                        default:
                          return promptKey;
                      }
                    };
                    
                    return (
                      <div key={key} className="bg-white/5 rounded-lg p-3">
                        <p className="text-gray-400 text-xs mb-1">{getPromptQuestion(key)}</p>
                        <p className="text-white text-sm">{String(value)}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            
            {request.note && (
              <div>
                <h3 className="text-white font-semibold mb-2">Looking for</h3>
                <p className="text-gray-300 text-sm italic">"{request.note}"</p>
              </div>
            )}
            
          </div>
        </div>
      </div>
      
      {/* Desktop: Two-column layout */}
      <div className="hidden md:grid md:grid-cols-2 md:gap-6">
        {/* Left side: Photo */}
        <div {...swipeHandlers} className="relative h-96 md:h-auto md:aspect-[3/4] w-full rounded-2xl overflow-hidden bg-gradient-to-br from-pink-500/20 to-purple-500/20 cursor-grab active:cursor-grabbing">
          <AnimatePresence initial={false} custom={direction}>
            {currentPhoto ? (
              <motion.div
                key={page}
                className="w-full h-full absolute"
                custom={direction}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ x: { type: "spring", stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={1}
                onDragEnd={(e, { offset, velocity }) => {
                  const swipe = swipePower(offset.x, velocity.x);
                  if (swipe < -swipeConfidenceThreshold) {
                    paginate(1);
                  } else if (swipe > swipeConfidenceThreshold) {
                    paginate(-1);
                  }
                }}
              >
                <Image
                  src={currentPhoto.url}
                  alt={`${request.user.name}'s photo`}
                  fill
                  className="object-cover"
                  priority
                />
              </motion.div>
            ) : (
              <div className="flex items-center justify-center h-full">
                <UserCircle className="w-32 h-32 text-white/50" />
              </div>
            )}
          </AnimatePresence>
          
          {/* Photo Navigation */}
          {hasPhotos && photos.length > 1 && (
            <>
              <div className="absolute top-2 left-2 bg-black/50 backdrop-blur-sm rounded-full px-2 py-1 text-white text-xs z-10">
                {imageIndex + 1} / {photos.length}
              </div>
              <button
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); handlePrevPhoto(); }}
                className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 backdrop-blur-sm rounded-full p-2 text-white hover:bg-black/70 transition-colors z-10"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleNextPhoto(); }}
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 backdrop-blur-sm rounded-full p-2 text-white hover:bg-black/70 transition-colors z-10"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1 z-10">
                {photos.map((_, index) => (
                  <motion.div
                    key={index}
                    className={`w-2 h-2 rounded-full transition-colors ${
                      index === imageIndex ? 'bg-white' : 'bg-white/50'
                    }`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.2 }}
                  />
                ))}
              </div>
            </>
          )}
          
          {/* Basic Info Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent z-10" />
          <div className="absolute bottom-0 left-0 right-0 p-6 z-20">
            <h2 className="text-3xl font-bold text-white mb-2">
              {getInitial(request.user.name.split(' ')[0])}, {request.userAge}
            </h2>
            <div className="flex items-center gap-3 text-white/90 mb-2">
              <MapPin className="w-4 h-4" />
              <span>{request.location || 'Location not specified'}</span>
            </div>
            <div className="flex items-center gap-4 flex-wrap">
              {request.preferredEvent && (
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-purple-400" />
                  <span className="text-purple-300 text-sm">
                    {request.preferredEvent.title}
                  </span>
                </div>
              )}
              {request.preferredClub && (
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-yellow-400" />
                  <span className="text-yellow-300 text-sm">
                    Prefers {request.preferredClub.name}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right side: Detailed Info */}
        <div className="max-h-96 md:max-h-full overflow-y-auto mobile-scroll pr-2">
          <style jsx>{`
            .mobile-scroll {
              -webkit-overflow-scrolling: touch;
              scrollbar-width: thin;
              scrollbar-color: rgba(255, 255, 255, 0.3) transparent;
            }
            .mobile-scroll::-webkit-scrollbar {
              width: 6px;
            }
            .mobile-scroll::-webkit-scrollbar-track {
              background: transparent;
            }
            .mobile-scroll::-webkit-scrollbar-thumb {
              background-color: rgba(255, 255, 255, 0.3);
              border-radius: 3px;
            }
          `}</style>
          <div className="space-y-4">
            {request.user.bio && (
              <div>
                <h3 className="text-white font-semibold mb-2">About</h3>
                <p className="text-gray-300 text-sm">{request.user.bio}</p>
              </div>
            )}
            
            {request.user.characteristics && (request.user.characteristics.height || (request.user.characteristics.lookingFor && Array.isArray(request.user.characteristics.lookingFor) && request.user.characteristics.lookingFor.length > 0)) && (
              <div>
                <h3 className="text-white font-semibold mb-2">Characteristics</h3>
                <div className="flex flex-wrap gap-1">
                  {request.user.characteristics.height && (
                    <Badge variant="secondary" className="bg-pink-500/20 text-pink-300 border-pink-500/30 px-2 py-0.5">
                      {request.user.characteristics.height}
                    </Badge>
                  )}
                  {request.user.characteristics.lookingFor && Array.isArray(request.user.characteristics.lookingFor) && request.user.characteristics.lookingFor.map((characteristic, index) => (
                    <Badge key={index} variant="secondary" className="bg-pink-500/20 text-pink-300 border-pink-500/30 px-2 py-0.5">
                      {characteristic}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            
            {request.user?.preferences && (request.user.preferences.preferredMusicGenres?.length || request.user.preferences.preferredEventTypes?.length) && (
              <div>
                <h3 className="text-white font-semibold mb-2">Vibe</h3>
                <div className="flex flex-wrap gap-2">
                  {request.user?.preferences?.preferredMusicGenres?.map((genre: string, index: number) => (
                    <Badge key={`music-${index}`} variant="secondary" className="bg-purple-500/20 text-purple-300 border-purple-500/30 px-2 py-0.5">
                      {genre}
                    </Badge>
                  ))}
                  {request.user?.preferences?.preferredEventTypes?.map((eventType: string, index: number) => (
                    <Badge key={`event-${index}`} variant="secondary" className="bg-blue-500/20 text-blue-300 border-blue-500/30 px-2 py-0.5">
                      {eventType}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            
            {request.user.prompts && Object.keys(request.user.prompts).length > 0 && (
              <div>
                <h3 className="text-white font-semibold mb-2">Prompts</h3>
                <div className="space-y-3">
                  {Object.entries(request.user.prompts).map(([key, value]) => {
                    // Map prompt keys to actual question text
                    const getPromptQuestion = (promptKey: string) => {
                      switch (promptKey) {
                        case 'prompt1':
                          return "I'm looking for someone who...";
                        case 'prompt2':
                          return "My ideal event partner would...";
                        case 'prompt3':
                          return "When it comes to events, I'm all about...";
                        case 'prompt4':
                          return "My perfect weekend plan involves...";
                        case 'prompt5':
                          return "Dealbreaker for me is someone who...";
                        default:
                          return promptKey;
                      }
                    };
                    
                    return (
                      <div key={key} className="bg-white/5 rounded-lg p-3">
                        <p className="text-gray-400 text-xs mb-1">{getPromptQuestion(key)}</p>
                        <p className="text-white text-sm">{String(value)}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            
            {request.note && (
              <div>
                <h3 className="text-white font-semibold mb-2">Looking for</h3>
                <p className="text-gray-300 text-sm italic">"{request.note}"</p>
              </div>
            )}
            
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-4 mt-6">
        <Button
          onClick={() => onSwipe(request.id, 'reject')}
          variant="outline"
          className="flex-1 border-red-500/50 text-red-400 hover:bg-red-500/10 bg-transparent rounded-2xl py-4 text-lg font-semibold"
        >
          <X className="w-6 h-6 mr-2" />
          Pass
        </Button>
        <Button
          onClick={() => onSwipe(request.id, 'accept')}
          className="flex-1 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 text-white rounded-2xl py-4 text-lg font-semibold"
        >
          <Heart className="w-6 h-6 mr-2" />
          Match
        </Button>
      </div>
    </div>
  )
}

export function StagMatchmaking({ session }: StagMatchmakingProps) {
  const router = useRouter()
  const { selectedLocation: autoDetectedLocation, isLoading: isLocationLoading } = useLocation()
  const [activeTab, setActiveTab] = useState("browse")
  const [manualLocation, setManualLocation] = useState<string | null>(null)
  
  // Use manual location if set, otherwise use auto-detected location
  const selectedLocation = manualLocation || autoDetectedLocation
  const [requests, setRequests] = useState<StagRequest[]>([])
  const [matches, setMatches] = useState<StagMatch[]>([])
  const [settings, setSettings] = useState<UserSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [currentRequestIndex, setCurrentRequestIndex] = useState(0)
  const [showFilters, setShowFilters] = useState(false)
  const [selectedMatch, setSelectedMatch] = useState<StagMatch | null>(null)
  const [selectedProfile, setSelectedProfile] = useState<{user: any, request?: any} | null>(null)
  const [activeFilters, setActiveFilters] = useState({
    minAge: 18,
    maxAge: 35,
    clubId: "any",
    eventId: "any"
  })
  
  // Derive values from session after hooks
  const userGender = session?.user?.gender || null
  const isGirl = userGender === 'FEMALE'
  const isBoy = userGender === 'MALE'
  const userId = session?.user?.id

  // Initialize manual location from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedLocation = localStorage.getItem('stag-it-selected-location')
      if (savedLocation) {
        setManualLocation(savedLocation || null)
      }
    }
  }, [])

  const handleSaveSettings = async (updatedSettings: UserSettings) => {
    try {
      setLoading(true);
      const response = await fetch('/api/stag/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedSettings),
      });

      if (!response.ok) {
        throw new Error('Failed to save settings');
      }

      const data = await response.json();
      setSettings(data.settings);
      toast.success('Settings saved successfully');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const fetchSettings = useCallback(async () => {
      try {
      const response = await fetch('/api/stag/settings')
      const data = await response.json()
          if (data.success) {
        setSettings(data.settings)
      } else {
      }
    } catch (error) {
      console.error("Error fetching settings:", error)
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchMatches = useCallback(async () => {
    try {
      const response = await fetch('/api/stag/matches')
      const data = await response.json()
      if (data.success) {
        setMatches(data.matches)
      }
    } catch (error) {
      console.error("Error fetching matches:", error)
    }
  }, [])

  const fetchRequests = useCallback(async (filters?: any) => {
    try {
      const finalFilters = { ...activeFilters, ...filters }
      const params = new URLSearchParams({
        minAge: (finalFilters.minAge || settings?.minAge || 18).toString(),
        maxAge: (finalFilters.maxAge || settings?.maxAge || 35).toString(),
        ...(finalFilters.clubId && finalFilters.clubId !== 'any' && { clubId: finalFilters.clubId }),
        ...(finalFilters.eventId && finalFilters.eventId !== 'any' && { eventId: finalFilters.eventId }),
        ...(filters?.location && { location: filters.location }),
        ...(!filters?.location && selectedLocation && { location: selectedLocation }),
        limit: "50"
      })

      
      const response = await fetch(`/api/stag/requests?${params}`)
      const data = await response.json()
      
      if (data.success) {
        setRequests(data.requests)
        setCurrentRequestIndex(0)
      } else {
      }
    } catch (error) {
      console.error("Error fetching requests:", error)
    }
  }, [settings, selectedLocation])

  useEffect(() => {
    const initializeData = async () => {
      if (session?.user) {
        try {
          // Fetch settings and matches in parallel
          const [settingsResponse, matchesResponse] = await Promise.all([
            fetch('/api/stag/settings'),
            fetch('/api/stag/matches')
          ])
          
          const settingsData = await settingsResponse.json()
          const matchesData = await matchesResponse.json()
          
          if (settingsData.success) {
            setSettings(settingsData.settings)
            setActiveFilters({
              minAge: settingsData.settings.minAge || 18,
              maxAge: settingsData.settings.maxAge || 35,
              clubId: "any",
              eventId: settingsData.settings.eventId || "any"
            })
          }
          if (matchesData.success) {
            setMatches(matchesData.matches)
          }
        } catch (error) {
          console.error("Error initializing data:", error)
        } finally {
          setLoading(false)
        }
      }
    }
    
    initializeData()
  }, [session])

  useEffect(() => {
    if (settings?.isMatchmakingEnabled && selectedLocation) {
      fetchRequests()
    }
  }, [settings, selectedLocation, activeFilters, fetchRequests])

  const handleSwipe = async (requestId: string, action: 'accept' | 'reject') => {
    try {
      if (action === 'accept') {
        const response = await fetch(`/api/stag/requests/${requestId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'accept' })
        });

        const data = await response.json();
        if (data.success) {
          if (data.match) {
            toast.success("It's a Match! 🎉");
            fetchMatches(); // Refresh the matches list
            fetchRequests(); // Refresh the requests list to hide matched requests
          } else {
            toast.success("Like sent successfully!");
            fetchRequests(); // Refresh the requests list to hide liked requests
          }
        } else {
          toast.error(data.error || "Failed to send like");
        }
      }

      // Move to next request
      setCurrentRequestIndex(prev => prev + 1);
    } catch (error) {
      console.error("Error handling swipe:", error);
      toast.error("Something went wrong");
    }
  };

  const handleEndMatch = async (matchId: string, reason?: string) => {
    try {
      const response = await fetch(`/api/stag/matches/${matchId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason })
      })

      if (response.ok) {
        toast.success("Match ended")
        fetchMatches()
        setSelectedMatch(null)
      }
    } catch (error) {
      console.error("Error ending match:", error)
      toast.error("Failed to end match")
    }
  }

  const handleBlockUser = async (matchId: string) => {
    try {
      const response = await fetch(`/api/stag/matches/${matchId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'block' })
      })

      if (response.ok) {
        toast.success("User blocked")
        fetchMatches()
        setSelectedMatch(null)
      }
    } catch (error) {
      console.error("Error blocking user:", error)
      toast.error("Failed to block user")
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600" />
      </div>
    )
  }

  // Show enable banner if matchmaking is disabled and not already on settings tab
  if (!settings?.isMatchmakingEnabled && activeTab !== 'settings') {
    return (
      <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden">
        <CardContent className="p-12 text-center">
          <div className="w-24 h-24 bg-gradient-to-r from-pink-600/20 to-purple-600/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <Heart className="w-12 h-12 text-pink-400" />
          </div>
          <h3 className="text-2xl font-semibold text-white mb-3">Enable Stag Matchmaking</h3>
          <p className="text-gray-400 text-lg mb-8">
            Connect with other club-goers and find the perfect partner for your night out
          </p>
          <Button
            onClick={() => setActiveTab("settings")}
            className="bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 text-white px-8 py-3 rounded-xl font-medium transition-all duration-300 hover:scale-105"
          >
            <Settings className="w-4 h-4 mr-2" />
            Enable in Settings
          </Button>
        </CardContent>
      </Card>
    )
  }

  const currentRequest = requests[currentRequestIndex]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-transparent">
            Stag Matching
          </h1>
          <p className="text-gray-400">Swipe for stag entries</p>
        </div>
        
        {/* Location Selector */}
        <div className="relative">
          <select 
            value={selectedLocation || ''}
            onChange={(e) => {
              const newLocation = e.target.value || null
              // Update manual location state
              setManualLocation(newLocation)
              // Update location in localStorage
              if (typeof window !== 'undefined') {
                localStorage.setItem('stag-it-selected-location', newLocation || '')
                // Trigger a refetch of requests with new location
                fetchRequests({ location: newLocation })
              }
            }}
            className="flex items-center gap-2 bg-black/40 border border-white/10 backdrop-blur-xl rounded-full px-4 py-2 text-white font-medium appearance-none cursor-pointer pr-8 hover:bg-black/50 transition-colors"
            disabled={isLocationLoading}
          >
            <option value="">All Locations</option>
            <option value="Jaipur">Jaipur</option>
            <option value="Raipur">Raipur</option>
            <option value="Bhilai">Bhilai</option>
          </select>
          <MapPin className="w-4 h-4 text-pink-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          {isLocationLoading && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-pink-400 border-t-transparent rounded-full animate-spin pointer-events-none" />
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        {/* Desktop Navigation - Full Grid */}
        <div className="hidden md:block">
          <TabsList className={`grid w-full bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl p-2 ${isGirl ? 'grid-cols-5' : 'grid-cols-5'}`}>
            {isGirl && (
              <TabsTrigger 
                value="browse" 
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-600 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-xl"
              >
                <Heart className="w-4 h-4 mr-2" />
                Browse
              </TabsTrigger>
            )}
            {isBoy && (
              <TabsTrigger 
                value="browse" 
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-600 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-xl"
              >
                <Heart className="w-4 h-4 mr-2" />
                Browse
              </TabsTrigger>
            )}
            <TabsTrigger 
              value="create" 
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-600 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-xl"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create
            </TabsTrigger>
            <TabsTrigger 
              value="my-requests" 
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-600 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-xl"
            >
              <Clock className="w-4 h-4 mr-2" />
              My Requests
            </TabsTrigger>
            <TabsTrigger 
              value="matches" 
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-600 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-xl"
            >
              <MessageCircle className="w-4 h-4 mr-2" />
              Matches ({matches.length})
            </TabsTrigger>
            <TabsTrigger 
              value="settings" 
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-600 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-xl"
            >
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Mobile Navigation - Scrollable */}
        <div className="md:hidden">
          <TabsList className="flex w-full bg-black/40 border-white/10 backdrop-blur-xl rounded-full p-1 overflow-x-auto scrollbar-hide gap-1">
            {isGirl && (
              <TabsTrigger 
                value="browse" 
                className="flex-shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-600 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-full px-2 py-1.5 min-w-fit"
              >
                <Heart className="w-3.5 h-3.5" />
                <span className="ml-0.5 text-[10px] leading-none">Browse</span>
              </TabsTrigger>
            )}
            {isBoy && (
              <TabsTrigger 
                value="browse" 
                className="flex-shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-600 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-full px-2 py-1.5 min-w-fit"
              >
                <Heart className="w-3.5 h-3.5" />
                <span className="ml-0.5 text-[10px] leading-none">Browse</span>
              </TabsTrigger>
            )}
            <TabsTrigger 
              value="create" 
              className="flex-shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-600 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-full px-2 py-1.5 min-w-fit"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="ml-0.5 text-[10px] leading-none">Create</span>
            </TabsTrigger>
            <TabsTrigger 
              value="my-requests" 
              className="flex-shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-600 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-full px-2 py-1.5 min-w-fit"
            >
              <Clock className="w-3.5 h-3.5" />
              <span className="ml-0.5 text-[10px] leading-none">Requests</span>
            </TabsTrigger>
            <TabsTrigger 
              value="matches" 
              className="flex-shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-600 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-full px-2 py-1.5 min-w-fit"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span className="ml-0.5 text-[10px] leading-none">Matches</span>
            </TabsTrigger>
            <TabsTrigger 
              value="settings" 
              className="flex-shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-600 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-full px-2 py-1.5 min-w-fit"
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="ml-0.5 text-[10px] leading-none">Settings</span>
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Browse Requests */}
        <TabsContent value="browse" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-white">
              {isGirl ? "Stag Requests" : "Available Requests"}
            </h2>
            <Button variant="outline" size="sm" onClick={() => setShowFilters(true)}>
              <Filter className="w-4 h-4 mr-2" />
              Filters
            </Button>
          </div>

            {showFilters && (
              <StagFilters
                onApplyFilters={fetchRequests}
                onClose={() => setShowFilters(false)}
                settings={settings}
                location={selectedLocation}
                filters={activeFilters}
                onFiltersChange={setActiveFilters}
              />
            )}

            {requests.length === 0 ? (
              <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden">
                <CardContent className="p-12 text-center">
                  <div className="w-24 h-24 bg-gradient-to-r from-pink-600/20 to-purple-600/20 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Heart className="w-12 h-12 text-pink-400" />
                  </div>
                  <h3 className="text-2xl font-semibold text-white mb-3">No requests found</h3>
                  <p className="text-gray-400 text-lg mb-8">
                    Try adjusting your filters or check back later
                  </p>
                  <Button
                    onClick={() => fetchRequests()}
                    className="bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700"
                  >
                    Refresh
                  </Button>
                </CardContent>
              </Card>
            ) : currentRequestIndex >= requests.length ? (
              <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden">
                <CardContent className="p-12 text-center">
                  <div className="w-24 h-24 bg-gradient-to-r from-pink-600/20 to-purple-600/20 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Sparkles className="w-12 h-12 text-pink-400" />
                  </div>
                  <h3 className="text-2xl font-semibold text-white mb-3">All caught up!</h3>
                  <p className="text-gray-400 text-lg mb-8">
                    You've seen all available requests. Check back later for new ones.
                  </p>
                  <Button
                    onClick={() => {
                      setCurrentRequestIndex(0)
                      fetchRequests()
                    }}
                    className="bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700"
                  >
                    Refresh
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="flex flex-col items-center">
                <EnhancedProfileCard 
                  request={currentRequest} 
                  onSwipe={handleSwipe} 
                />
              </div>
            )}
          </TabsContent>

        {/* Create Request */}
        <TabsContent value="create">
          <StagRequestForm 
            onRequestCreated={() => setActiveTab("my-requests")} 
            setActiveTab={setActiveTab}
          />
        </TabsContent>

        {/* My Requests */}
        <TabsContent value="my-requests">
          <StagMyRequests />
        </TabsContent>

        {/* Matches */}
        <TabsContent value="matches" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-white">Your Matches</h2>
            <Badge className="bg-pink-500/20 text-pink-400 border-pink-500/30">
              {matches.length} active
            </Badge>
          </div>

          {matches.length === 0 ? (
            <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden">
              <CardContent className="p-12 text-center">
                <div className="w-24 h-24 bg-gradient-to-r from-pink-600/20 to-purple-600/20 rounded-full flex items-center justify-center mx-auto mb-6">
                  <MessageCircle className="w-12 h-12 text-pink-400" />
                </div>
                <h3 className="text-2xl font-semibold text-white mb-3">No matches yet</h3>
                <p className="text-gray-400 text-lg">
                  {isGirl ? "Start browsing requests to find matches" : "Create a request to get matched"}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {matches.map((match) => {
                const otherUser = isGirl ? match.boy : match.girl
                const lastMessage = match.chats[0]
                
                return (
                  <Card
                    key={match.id}
                    className="group bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden hover:bg-black/60 transition-all duration-300"
                  >
                    <div className="flex items-center gap-3 p-4">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-pink-500/20 to-purple-500/20 flex items-center justify-center border-2 border-white/20">
                        <span className="text-white font-semibold text-lg">
                          {getInitial(otherUser.name)}
                        </span>
                      </div>
                      
                      <div className="flex-1">
                        <h4 className="text-white font-medium">{getInitial(otherUser.name)}</h4>
                        {match.request.preferredClub && (
                          <div className="flex items-center gap-1">
                            <Star className="w-3 h-3 text-yellow-400" />
                            <span className="text-yellow-300 text-xs">
                              {match.request.preferredClub.name}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedProfile({
                              user: otherUser,
                              request: match.request
                            });
                          }}
                          className="text-gray-300 border-gray-600 hover:text-white hover:border-gray-500"
                        >
                          View Profile
                        </Button>
                        <Button 
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedMatch(match);
                          }}
                          className="bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 text-white"
                        >
                          Chat
                        </Button>
                      </div>
                    </div>

                    <CardContent className="p-4 pt-0">
                      {lastMessage ? (
                        <p className="text-gray-400 text-sm line-clamp-2">
                          {lastMessage.senderId === session?.user?.id ? "You: " : ""}
                          {lastMessage.message}
                        </p>
                      ) : (
                        <p className="text-gray-500 text-sm italic">Start a conversation</p>
                      )}
                      
                      <p className="text-gray-500 text-xs mt-2">
                        Matched {new Date(match.matchedAt).toLocaleDateString()}
                      </p>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* Settings */}
        <TabsContent value="settings">
          <StagSettings 
            settings={settings} 
            onSettingsUpdate={(newSettings) => {
              setSettings(newSettings)
              if (isGirl && newSettings.isMatchmakingEnabled) {
                fetchRequests()
              }
            }} 
          />
        </TabsContent>
      </Tabs>

      {/* Chat Modal */}
      {selectedMatch && (
        <StagChat
          match={selectedMatch}
          onClose={() => setSelectedMatch(null)}
          onEndMatch={handleEndMatch}
          onBlockUser={handleBlockUser}
        />
      )}

      {/* Profile Modal */}
      {selectedProfile && (
        <ProfileModal
          user={selectedProfile.user}
          request={selectedProfile.request}
          onClose={() => setSelectedProfile(null)}
        />
      )}
    </div>
  )
}
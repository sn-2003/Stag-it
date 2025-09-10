"use client"

import { useState, useEffect } from "react"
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
  Sparkles,
  Clock,
  Star
} from "lucide-react"
import Image from "next/image"
import { StagRequestForm } from "./stag-request-form"
import { StagSettings } from "./stag-settings"
import { StagFilters } from "./stag-filters"
import { StagChat } from "./stag-chat"
import { StagMyRequests } from "./stag-my-requests"
import { StagStatsCard } from "./stag-stats-card"
import { toast } from "sonner"

interface StagRequest {
  id: string
  note?: string
  location?: string
  userAge?: number
  distance?: number
  createdAt: string
  expiresAt: string
  user: {
    id: string
    name: string
    image?: string
    dateOfBirth?: string
  }
  preferredClub?: {
    id: string
    name: string
    location: string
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
  maxDistance: number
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

export function StagMatchmaking({ session }: StagMatchmakingProps) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState("browse")
  const [requests, setRequests] = useState<StagRequest[]>([])
  const [matches, setMatches] = useState<StagMatch[]>([])
  const [settings, setSettings] = useState<UserSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [currentRequestIndex, setCurrentRequestIndex] = useState(0)
  const [showFilters, setShowFilters] = useState(false)
  const [selectedMatch, setSelectedMatch] = useState<StagMatch | null>(null)
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null)
  
  // Derive values from session after hooks
  const userGender = session?.user?.gender || null
  const isGirl = userGender === 'FEMALE'
  const isBoy = userGender === 'MALE'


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


  useEffect(() => {
    if (session?.user) {
      fetchSettings()
      fetchMatches()
      if (isGirl) {
        getUserLocation()
      }
    }
  }, [session, isGirl])

  useEffect(() => {
    if (isGirl && settings?.isMatchmakingEnabled && userLocation) {
      fetchRequests()
    }
  }, [isGirl, settings, userLocation])

  const getUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          })
        },
        (error) => {
          console.error("Error getting location:", error)
          // Continue without location
        }
      )
    }
  }

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/stag/settings')
      const data = await response.json()
      if (data.success) {
        setSettings(data.settings)
      }
    } catch (error) {
      console.error("Error fetching settings:", error)
    } finally {
      setLoading(false)
    }
  }

  const fetchRequests = async (filters?: any) => {
    if (!userLocation) return

    try {
      const params = new URLSearchParams({
        latitude: userLocation.lat.toString(),
        longitude: userLocation.lng.toString(),
        maxDistance: (filters?.maxDistance || settings?.maxDistance || 10).toString(),
        minAge: (filters?.minAge || settings?.minAge || 18).toString(),
        maxAge: (filters?.maxAge || settings?.maxAge || 35).toString(),
        ...(filters?.clubId && { clubId: filters.clubId }),
        limit: "50"
      })

      const response = await fetch(`/api/stag/requests?${params}`)
      const data = await response.json()
      
      if (data.success) {
        setRequests(data.requests)
        setCurrentRequestIndex(0)
      }
    } catch (error) {
      console.error("Error fetching requests:", error)
    }
  }

  const fetchMatches = async () => {
    try {
      const response = await fetch('/api/stag/matches')
      const data = await response.json()
      if (data.success) {
        setMatches(data.matches)
      }
    } catch (error) {
      console.error("Error fetching matches:", error)
    }
  }

  const handleSwipe = async (requestId: string, action: 'accept' | 'reject') => {
    try {
      if (action === 'accept') {
        const response = await fetch(`/api/stag/requests/${requestId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'accept' })
        })

        const data = await response.json()
        if (data.success) {
          toast.success("Match created! You can now chat.")
          fetchMatches()
        } else {
          toast.error(data.error || "Failed to create match")
        }
      }

      // Move to next request
      setCurrentRequestIndex(prev => prev + 1)
    } catch (error) {
      console.error("Error handling swipe:", error)
      toast.error("Something went wrong")
    }
  }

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
            Stag Matchmaking
          </h1>
          <p className="text-gray-400">Find your perfect club partner</p>
        </div>
        <StagStatsCard />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl p-2">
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
              value="create" 
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-600 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-xl"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Request
            </TabsTrigger>
          )}
          {isBoy && (
            <TabsTrigger 
              value="my-requests" 
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-600 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-xl"
            >
              <Clock className="w-4 h-4 mr-2" />
              My Requests
            </TabsTrigger>
          )}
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

        {/* Browse Requests (Girls Only) */}
        {isGirl && (
          <TabsContent value="browse" className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white">Stag Matchmaking</h2>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setShowFilters(true)}>
                  <Filter className="w-4 h-4 mr-2" />
                  Filters
                </Button>
                <StagSettings 
                  settings={settings} 
                  onSettingsUpdate={handleSaveSettings}
                />
              </div>
            </div>

            {showFilters && (
              <StagFilters
                onApplyFilters={fetchRequests}
                settings={settings}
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
              <div className="max-w-md mx-auto">
                <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden">
                  <div className="relative h-80 bg-gradient-to-br from-pink-500/20 to-purple-500/20">
                    {currentRequest.user.image ? (
                      <Image
                        src={currentRequest.user.image}
                        alt={currentRequest.user.name}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full">
                        <Users className="w-24 h-24 text-white/50" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    
                    {/* User Info Overlay */}
                    <div className="absolute bottom-4 left-4 right-4">
                      <h3 className="text-2xl font-bold text-white mb-2">
                        {settings?.hideFullName ? 
                          currentRequest.user.name.split(' ')[0] : 
                          currentRequest.user.name
                        }
                      </h3>
                      <div className="flex items-center gap-4 text-gray-300 mb-3">
                        {currentRequest.userAge && (
                          <span>{currentRequest.userAge} years old</span>
                        )}
                        {currentRequest.distance && (
                          <div className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            <span>{currentRequest.distance} km away</span>
                          </div>
                        )}
                      </div>
                      
                      {currentRequest.preferredClub && (
                        <div className="flex items-center gap-2 mb-2">
                          <Star className="w-4 h-4 text-yellow-400" />
                          <span className="text-yellow-300 text-sm">
                            Prefers {currentRequest.preferredClub.name}
                          </span>
                        </div>
                      )}
                      
                      {currentRequest.note && (
                        <p className="text-gray-300 text-sm bg-black/40 rounded-lg p-3 backdrop-blur-sm">
                          "{currentRequest.note}"
                        </p>
                      )}
                    </div>

                    {/* Request Counter */}
                    <div className="absolute top-4 right-4 bg-black/50 backdrop-blur-sm rounded-full px-3 py-1">
                      <span className="text-white text-sm">
                        {currentRequestIndex + 1} / {requests.length}
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <CardContent className="p-6">
                    <div className="flex gap-4">
                      <Button
                        onClick={() => handleSwipe(currentRequest.id, 'reject')}
                        variant="outline"
                        className="flex-1 border-red-500/50 text-red-400 hover:bg-red-500/10 bg-transparent rounded-xl py-3"
                      >
                        <X className="w-5 h-5 mr-2" />
                        Pass
                      </Button>
                      <Button
                        onClick={() => handleSwipe(currentRequest.id, 'accept')}
                        className="flex-1 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 text-white rounded-xl py-3"
                      >
                        <Heart className="w-5 h-5 mr-2" />
                        Match
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>
        )}

        {/* Create Request (Boys Only) */}
        {isBoy && (
          <TabsContent value="create">
            <StagRequestForm onRequestCreated={() => setActiveTab("my-requests")} />
          </TabsContent>
        )}

        {/* My Requests (Boys Only) */}
        {isBoy && (
          <TabsContent value="my-requests">
            <StagMyRequests />
          </TabsContent>
        )}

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
                    className="group bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden hover:bg-black/60 transition-all duration-300 cursor-pointer"
                    onClick={() => setSelectedMatch(match)}
                  >
                    <div className="relative h-32 bg-gradient-to-br from-pink-500/20 to-purple-500/20">
                      {otherUser.image ? (
                        <Image
                          src={otherUser.image}
                          alt={otherUser.name}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <Users className="w-12 h-12 text-white/50" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      
                      <div className="absolute bottom-2 left-2">
                        <h4 className="text-white font-medium">{otherUser.name}</h4>
                      </div>
                    </div>

                    <CardContent className="p-4">
                      {match.request.preferredClub && (
                        <div className="flex items-center gap-2 mb-2">
                          <Star className="w-3 h-3 text-yellow-400" />
                          <span className="text-yellow-300 text-xs">
                            {match.request.preferredClub.name}
                          </span>
                        </div>
                      )}
                      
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
    </div>
  )
}
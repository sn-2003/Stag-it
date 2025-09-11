"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Clock, Star, MapPin, Trash2, Heart, Users, Calendar } from "lucide-react"
import Image from "next/image"
import { toast } from "sonner"

interface StagRequest {
  id: string
  note?: string
  location?: string
  isActive: boolean
  expiresAt: string
  createdAt: string
  preferredClub?: {
    id: string
    name: string
    location: string
  }
  matches: Array<{
    id: string
    status: string
    girl: {
      id: string
      name: string
      image?: string
    }
  }>
}

export function StagMyRequests() {
  const [requests, setRequests] = useState<StagRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    todayRequestCount: 0,
    maxDailyRequests: 5
  })

  useEffect(() => {
    fetchRequests()
  }, [])

  const fetchRequests = async () => {
    try {
      const response = await fetch('/api/stag/my-requests')
      const data = await response.json()
      if (data.success) {
        setRequests(data.requests)
        setStats({
          todayRequestCount: data.todayRequestCount,
          maxDailyRequests: data.maxDailyRequests
        })
      }
    } catch (error) {
      console.error("Error fetching requests:", error)
    } finally {
      setLoading(false)
    }
  }

  const deleteRequest = async (requestId: string) => {
    try {
      const response = await fetch(`/api/stag/requests/${requestId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        toast.success("Request deleted")
        fetchRequests()
      } else {
        toast.error("Failed to delete request")
      }
    } catch (error) {
      console.error("Error deleting request:", error)
      toast.error("Something went wrong")
    }
  }

  const getRequestStatus = (request: StagRequest) => {
    if (!request.isActive) {
      return { label: "Inactive", color: "bg-gray-500/20 text-gray-400 border-gray-500/30" }
    }
    
    if (new Date(request.expiresAt) < new Date()) {
      return { label: "Expired", color: "bg-red-500/20 text-red-400 border-red-500/30" }
    }
    
    if (request.matches.length > 0) {
      return { label: "Matched", color: "bg-green-500/20 text-green-400 border-green-500/30" }
    }
    
    return { label: "Active", color: "bg-blue-500/20 text-blue-400 border-blue-500/30" }
  }

  const formatTimeRemaining = (expiresAt: string) => {
    const now = new Date()
    const expires = new Date(expiresAt)
    const diff = expires.getTime() - now.getTime()
    
    if (diff <= 0) return "Expired"
    
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
    
    if (hours > 0) {
      return `${hours}h ${minutes}m remaining`
    }
    return `${minutes}m remaining`
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-white">{stats.todayRequestCount}</div>
            <div className="text-sm text-gray-400">Requests Today</div>
            <div className="text-xs text-gray-500 mt-1">
              {stats.maxDailyRequests - stats.todayRequestCount} remaining
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-white">{requests.length}</div>
            <div className="text-sm text-gray-400">Total Requests</div>
          </CardContent>
        </Card>
        
        <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-400">
              {requests.filter(r => r.matches.length > 0).length}
            </div>
            <div className="text-sm text-gray-400">Successful Matches</div>
          </CardContent>
        </Card>
      </div>

      {/* Requests List */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-white">Your Requests</h2>
        
        {requests.length === 0 ? (
          <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden">
            <CardContent className="p-12 text-center">
              <div className="w-24 h-24 bg-gradient-to-r from-pink-600/20 to-purple-600/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Clock className="w-12 h-12 text-pink-400" />
              </div>
              <h3 className="text-2xl font-semibold text-white mb-3">No requests yet</h3>
              <p className="text-gray-400 text-lg">
                Create your first request to start finding club partners
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {requests.map((request) => {
              const status = getRequestStatus(request)
              
              return (
                <Card key={request.id} className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <Badge className={`${status.color} px-3 py-1 rounded-full`}>
                            {status.label}
                          </Badge>
                          {request.isActive && new Date(request.expiresAt) > new Date() && (
                            <span className="text-gray-400 text-sm">
                              {formatTimeRemaining(request.expiresAt)}
                            </span>
                          )}
                        </div>
                        
                        {request.preferredClub && (
                          <div className="flex items-center gap-2 mb-2">
                            <Star className="w-4 h-4 text-yellow-400" />
                            <span className="text-yellow-300 text-sm">
                              {request.preferredClub.name}
                            </span>
                            <span className="text-gray-400 text-sm">
                              - {request.preferredClub.location}
                            </span>
                          </div>
                        )}
                        
                        {request.note && (
                          <p className="text-gray-300 text-sm mb-3 bg-white/5 rounded-lg p-3">
                            "{request.note}"
                          </p>
                        )}
                        
                        <div className="flex items-center gap-4 text-gray-400 text-sm">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            <span>Created {new Date(request.createdAt).toLocaleDateString()}</span>
                          </div>
                          {request.location && (
                            <div className="flex items-center gap-1">
                              <MapPin className="w-4 h-4" />
                              <span>{request.location}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      {request.isActive && new Date(request.expiresAt) > new Date() && (
                        <Button
                          onClick={() => deleteRequest(request.id)}
                          variant="outline"
                          size="sm"
                          className="border-red-500/50 text-red-400 hover:bg-red-500/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>

                    {/* Matches */}
                    {request.matches.length > 0 && (
                      <div className="border-t border-white/10 pt-4">
                        <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                          <Heart className="w-4 h-4 text-pink-400" />
                          Matches ({request.matches.length})
                        </h4>
                        <div className="flex gap-3">
                          {request.matches.map((match) => (
                            <div key={match.id} className="flex items-center gap-2 bg-white/5 rounded-lg p-2">
                              {match.girl.image ? (
                                <Image
                                  src={match.girl.image}
                                  alt={match.girl.name}
                                  width={24}
                                  height={24}
                                  className="rounded-full"
                                />
                              ) : (
                                <div className="w-6 h-6 bg-pink-500/20 rounded-full flex items-center justify-center">
                                  <Users className="w-3 h-3 text-white" />
                                </div>
                              )}
                              <span className="text-white text-sm">{match.girl.name}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
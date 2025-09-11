"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { useSession } from "next-auth/react"
import { Heart, Users, TrendingUp, Clock } from "lucide-react"

interface Stats {
  totalRequests?: number
  activeRequests?: number
  totalMatches: number
  successRate?: number
  totalRequestsViewed?: number
  activeMatches?: number
}

export function StagStatsCard() {
  const { data: session } = useSession()
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  const userGender = session?.user?.gender
  const isGirl = userGender === 'FEMALE'

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/stag/stats')
      const data = await response.json()
      if (data.success) {
        setStats(data.stats)
      }
    } catch (error) {
      console.error("Error fetching stats:", error)
    } finally {
      setLoading(false)
    }
  }

  if (loading || !stats) {
    return (
      <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl w-64">
        <CardContent className="p-4">
          <div className="animate-pulse space-y-2">
            <div className="h-4 bg-gray-700 rounded w-3/4"></div>
            <div className="h-6 bg-gray-700 rounded w-1/2"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl">
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          {isGirl ? (
            <>
              <div className="text-center">
                <div className="text-lg font-bold text-white">{stats.totalMatches}</div>
                <div className="text-xs text-gray-400">Total Matches</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-pink-400">{stats.activeMatches || 0}</div>
                <div className="text-xs text-gray-400">Active Chats</div>
              </div>
            </>
          ) : (
            <>
              <div className="text-center">
                <div className="text-lg font-bold text-white">{stats.totalRequests || 0}</div>
                <div className="text-xs text-gray-400">Total Requests</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-green-400">{stats.successRate || 0}%</div>
                <div className="text-xs text-gray-400">Success Rate</div>
              </div>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
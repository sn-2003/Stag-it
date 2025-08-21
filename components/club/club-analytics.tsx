"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { BarChart3, TrendingUp, Users, DollarSign, Calendar } from "lucide-react"

interface ClubAnalyticsProps {
  clubId: string
}

interface AnalyticsData {
  eventPerformance: { event: string; ticketsSold: number; revenue: number }[]
  categoryStats: { category: string; count: number; revenue: number }[]
}

export function ClubAnalytics({ clubId }: ClubAnalyticsProps) {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAnalytics()
  }, [clubId])

  const fetchAnalytics = async () => {
    try {
      const response = await fetch(`/api/club/${clubId}/analytics`)
      const data = await response.json()
      
      if (response.ok) {
        setAnalytics(data)
      }
    } catch (error) {
      console.error("Error fetching analytics:", error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading analytics...</div>
      </div>
    )
  }

  if (!analytics) {
    return <div className="text-center text-gray-400">No analytics data available</div>
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Analytics Dashboard</h2>

      {/* Top Events Performance */}
      <Card className="bg-gray-900/50 border-gray-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-pink-500" />
            Event Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {analytics.eventPerformance.slice(0, 5).map((event, index) => (
              <div key={index} className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
                <div>
                  <h4 className="font-semibold">{event.event}</h4>
                  <p className="text-sm text-gray-400">{event.ticketsSold} tickets sold</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-green-400">₹{event.revenue.toLocaleString()}</p>
                  <p className="text-sm text-gray-400">Revenue</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Category Performance */}
      <Card className="bg-gray-900/50 border-gray-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-purple-500" />
            Category Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {analytics.categoryStats.map((category, index) => (
              <div key={index} className="p-4 bg-gray-800/50 rounded-lg">
                <h4 className="font-semibold mb-2">{category.category}</h4>
                <div className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Events:</span>
                    <span>{category.count}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Revenue:</span>
                    <span className="text-green-400">₹{category.revenue.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-gray-900/50 border-gray-800">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Avg. Ticket Price</p>
                <p className="text-2xl font-bold">
                  ₹
                  {analytics.eventPerformance.length > 0
                    ? Math.round(
                        analytics.eventPerformance.reduce(
                          (sum, e) => sum + e.revenue / Math.max(e.ticketsSold, 1),
                          0,
                        ) / analytics.eventPerformance.length,
                      )
                    : 0}
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-900/50 border-gray-800">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Avg. Attendance</p>
                <p className="text-2xl font-bold">
                  {analytics.eventPerformance.length > 0
                    ? Math.round(
                        analytics.eventPerformance.reduce((sum, e) => sum + e.ticketsSold, 0) /
                          analytics.eventPerformance.length,
                      )
                    : 0}
                </p>
              </div>
              <Users className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-900/50 border-gray-800">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Most Popular</p>
                <p className="text-2xl font-bold">
                  {analytics.categoryStats.length > 0
                    ? analytics.categoryStats.reduce((max, cat) => (cat.count > max.count ? cat : max)).category
                    : "N/A"}
                </p>
              </div>
              <Calendar className="h-8 w-8 text-pink-500" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
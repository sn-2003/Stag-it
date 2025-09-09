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
      if (response.ok) setAnalytics(data)
    } catch (error) {
      console.error("Error fetching analytics:", error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading analytics...</div>
      </div>
    )
  }

  if (!analytics) {
    return <div className="text-center text-muted-foreground">No analytics data available</div>
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Analytics Dashboard</h2>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-muted-foreground" />
            Event Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {analytics.eventPerformance.slice(0, 5).map((event, index) => (
              <div key={index} className="flex items-center justify-between p-3 rounded-md bg-muted/30">
                <div>
                  <h4 className="font-medium">{event.event}</h4>
                  <p className="text-sm text-muted-foreground">{event.ticketsSold} tickets sold</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-green-600 dark:text-green-400">₹{event.revenue.toLocaleString()}</p>
                  <p className="text-sm text-muted-foreground">Revenue</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-muted-foreground" />
            Category Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {analytics.categoryStats.map((category, index) => (
              <div key={index} className="p-4 rounded-md bg-muted/30">
                <h4 className="font-medium mb-2">{category.category}</h4>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Events:</span><span>{category.count}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Revenue:</span><span className="text-green-600 dark:text-green-400">₹{category.revenue.toLocaleString()}</span></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Avg. Ticket Price</p>
                <p className="text-2xl font-semibold">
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
              <DollarSign className="h-7 w-7 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Avg. Attendance</p>
                <p className="text-2xl font-semibold">
                  {analytics.eventPerformance.length > 0
                    ? Math.round(
                        analytics.eventPerformance.reduce((sum, e) => sum + e.ticketsSold, 0) /
                          analytics.eventPerformance.length,
                      )
                    : 0}
                </p>
              </div>
              <Users className="h-7 w-7 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Most Popular</p>
                <p className="text-2xl font-semibold">
                  {analytics.categoryStats.length > 0
                    ? analytics.categoryStats.reduce((max, cat) => (cat.count > max.count ? cat : max)).category
                    : "N/A"}
                </p>
              </div>
              <Calendar className="h-7 w-7 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

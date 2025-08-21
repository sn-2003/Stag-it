"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/client"
import { BarChart3, TrendingUp, Users, DollarSign, Calendar } from "lucide-react"

interface ClubAnalyticsProps {
  clubId: string
}

interface AnalyticsData {
  monthlyRevenue: { month: string; revenue: number }[]
  eventPerformance: { event: string; tickets_sold: number; revenue: number }[]
  categoryStats: { category: string; count: number; revenue: number }[]
  recentStats: {
    thisMonth: { revenue: number; tickets: number; events: number }
    lastMonth: { revenue: number; tickets: number; events: number }
  }
}

export function ClubAnalytics({ clubId }: ClubAnalyticsProps) {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    fetchAnalytics()
  }, [clubId])

  const fetchAnalytics = async () => {
    try {
      // This is a simplified version - in production, you'd want more sophisticated analytics
      const { data: events } = await supabase
        .from("events")
        .select(`
          id,
          title,
          category,
          date,
          price,
          tickets:tickets(count, status),
          payments:payments(amount, status, created_at)
        `)
        .eq("club_id", clubId)

      if (events) {
        // Process analytics data
        const processedAnalytics: AnalyticsData = {
          monthlyRevenue: [],
          eventPerformance: [],
          categoryStats: [],
          recentStats: {
            thisMonth: { revenue: 0, tickets: 0, events: 0 },
            lastMonth: { revenue: 0, tickets: 0, events: 0 },
          },
        }

        // Calculate event performance
        processedAnalytics.eventPerformance = events.map((event) => ({
          event: event.title,
          tickets_sold: event.tickets?.filter((t: any) => t.status === "confirmed").length || 0,
          revenue:
            event.payments
              ?.filter((p: any) => p.status === "completed")
              .reduce((sum: number, p: any) => sum + p.amount, 0) || 0,
        }))

        // Calculate category stats
        const categoryMap = new Map()
        events.forEach((event) => {
          const existing = categoryMap.get(event.category) || { count: 0, revenue: 0 }
          const revenue =
            event.payments
              ?.filter((p: any) => p.status === "completed")
              .reduce((sum: number, p: any) => sum + p.amount, 0) || 0
          categoryMap.set(event.category, {
            count: existing.count + 1,
            revenue: existing.revenue + revenue,
          })
        })

        processedAnalytics.categoryStats = Array.from(categoryMap.entries()).map(([category, stats]) => ({
          category,
          ...stats,
        }))

        setAnalytics(processedAnalytics)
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
                  <p className="text-sm text-gray-400">{event.tickets_sold} tickets sold</p>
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
                          (sum, e) => sum + e.revenue / Math.max(e.tickets_sold, 1),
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
                        analytics.eventPerformance.reduce((sum, e) => sum + e.tickets_sold, 0) /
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

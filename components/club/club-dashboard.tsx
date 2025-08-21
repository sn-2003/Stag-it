"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { createClient } from "@/lib/supabase/client"
import { Calendar, Users, DollarSign, TrendingUp, Settings, BarChart3, QrCode } from "lucide-react"
import { EventManagement } from "./event-management"
import { ClubAnalytics } from "./club-analytics"
import { ClubProfile } from "./club-profile"
import { QRScanner } from "./qr-scanner"

interface Club {
  id: string
  name: string
  verification_status: string
  capacity: number
  description: string
  address: string
  city: string
}

interface ClubDashboardProps {
  club: Club
}

export function ClubDashboard({ club }: ClubDashboardProps) {
  const [stats, setStats] = useState({
    totalEvents: 0,
    activeEvents: 0,
    totalRevenue: 0,
    totalAttendees: 0,
  })
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      // Fetch events count
      const { count: totalEvents } = await supabase
        .from("events")
        .select("*", { count: "exact", head: true })
        .eq("club_id", club.id)

      const { count: activeEvents } = await supabase
        .from("events")
        .select("*", { count: "exact", head: true })
        .eq("club_id", club.id)
        .gte("date", new Date().toISOString())

      // Fetch revenue and attendees
      const { data: payments } = await supabase
        .from("payments")
        .select("amount")
        .eq("status", "completed")
        .in(
          "ticket_id",
          supabase
            .from("tickets")
            .select("id")
            .in("event_id", supabase.from("events").select("id").eq("club_id", club.id)),
        )

      const { count: totalAttendees } = await supabase
        .from("tickets")
        .select("*", { count: "exact", head: true })
        .eq("status", "confirmed")
        .in("event_id", supabase.from("events").select("id").eq("club_id", club.id))

      const totalRevenue = payments?.reduce((sum, payment) => sum + payment.amount, 0) || 0

      setStats({
        totalEvents: totalEvents || 0,
        activeEvents: activeEvents || 0,
        totalRevenue,
        totalAttendees: totalAttendees || 0,
      })
    } catch (error) {
      console.error("Error fetching stats:", error)
    } finally {
      setLoading(false)
    }
  }

  const getVerificationBadge = () => {
    const status = club.verification_status
    const colors = {
      pending: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
      verified: "bg-green-500/20 text-green-400 border-green-500/30",
      rejected: "bg-red-500/20 text-red-400 border-red-500/30",
    }

    return (
      <Badge className={colors[status as keyof typeof colors] || colors.pending}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    )
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-pink-500 to-purple-600 bg-clip-text text-transparent mb-2">
              {club.name}
            </h1>
            <div className="flex items-center gap-4">
              {getVerificationBadge()}
              <span className="text-gray-400">Capacity: {club.capacity}</span>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gray-900/50 border-gray-800">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Total Events</p>
                  <p className="text-2xl font-bold">{stats.totalEvents}</p>
                </div>
                <Calendar className="h-8 w-8 text-pink-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 border-gray-800">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Active Events</p>
                  <p className="text-2xl font-bold">{stats.activeEvents}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 border-gray-800">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Total Revenue</p>
                  <p className="text-2xl font-bold">₹{stats.totalRevenue.toLocaleString()}</p>
                </div>
                <DollarSign className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 border-gray-800">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Total Attendees</p>
                  <p className="text-2xl font-bold">{stats.totalAttendees}</p>
                </div>
                <Users className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="events" className="space-y-6">
          <TabsList className="bg-gray-900/50 border-gray-800">
            <TabsTrigger value="events" className="data-[state=active]:bg-pink-500/20">
              <Calendar className="h-4 w-4 mr-2" />
              Events
            </TabsTrigger>
            <TabsTrigger value="scanner" className="data-[state=active]:bg-pink-500/20">
              <QrCode className="h-4 w-4 mr-2" />
              QR Scanner
            </TabsTrigger>
            <TabsTrigger value="analytics" className="data-[state=active]:bg-pink-500/20">
              <BarChart3 className="h-4 w-4 mr-2" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="profile" className="data-[state=active]:bg-pink-500/20">
              <Settings className="h-4 w-4 mr-2" />
              Profile
            </TabsTrigger>
          </TabsList>

          <TabsContent value="events">
            <EventManagement clubId={club.id} />
          </TabsContent>

          <TabsContent value="scanner">
            <QRScanner clubId={club.id} />
          </TabsContent>

          <TabsContent value="analytics">
            <ClubAnalytics clubId={club.id} />
          </TabsContent>

          <TabsContent value="profile">
            <ClubProfile club={club} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

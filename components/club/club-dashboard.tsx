"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { 
  BarChart3, 
  Calendar, 
  Users, 
  DollarSign, 
  QrCode, 
  Upload, 
  Plus,
  Settings,
  TrendingUp,
  Eye,
  Edit,
  Trash2
} from "lucide-react"
import { EventManagement } from "./event-management"
import { ClubProfile } from "./club-profile"
import { ClubAnalytics } from "./club-analytics"
import { QRScanner } from "./qr-scanner"
import { MenuUpload } from "./menu-upload"
import { RegistrationTracker } from "./registration-tracker"

interface Club {
  id: string
  name: string
  description: string
  location: string
  address: string
  phone: string
  email: string
  websiteUrl?: string
  capacity: number
  verificationStatus: string
  licenseNumber: string
  logoUrl?: string
  coverImageUrl?: string
  isVerified: boolean
}

interface ClubStats {
  totalEvents: number
  activeEvents: number
  totalRevenue: number
  totalAttendees: number
}

interface ClubDashboardProps {
  club: Club
}

export function ClubDashboard({ club }: ClubDashboardProps) {
  const [activeTab, setActiveTab] = useState("overview")
  const [stats, setStats] = useState<ClubStats>({
    totalEvents: 0,
    activeEvents: 0,
    totalRevenue: 0,
    totalAttendees: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [club.id])

  const fetchStats = async () => {
    try {
      const response = await fetch(`/api/club/${club.id}/stats`)
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error("Error fetching stats:", error)
    } finally {
      setLoading(false)
    }
  }

  const getVerificationBadge = () => {
    const status = club.verificationStatus
    const colors = {
      PENDING: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
      APPROVED: "bg-green-500/20 text-green-400 border-green-500/30",
      REJECTED: "bg-red-500/20 text-red-400 border-red-500/30",
    }

    return (
      <Badge className={colors[status as keyof typeof colors] || colors.PENDING}>
        {status.charAt(0).toUpperCase() + status.slice(1).toLowerCase()}
      </Badge>
    )
  }

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Background effects */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 via-black to-cyan-900/20" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl animate-pulse" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                {club.name}
              </h1>
              <p className="text-gray-400">{club.location}</p>
            </div>
            <div className="flex items-center gap-4">
              {getVerificationBadge()}
              <Button
                onClick={() => setActiveTab("profile")}
                variant="outline"
                className="border-blue-500/50 text-blue-400 hover:bg-blue-500/10 bg-transparent"
              >
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </Button>
            </div>
          </div>

          {/* Quick Stats */}
          {!loading && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <Card className="bg-white/5 border-blue-500/20 backdrop-blur-sm">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-400 text-sm">Total Events</p>
                      <p className="text-2xl font-bold text-white">{stats.totalEvents}</p>
                    </div>
                    <Calendar className="h-8 w-8 text-blue-500" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/5 border-blue-500/20 backdrop-blur-sm">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-400 text-sm">Active Events</p>
                      <p className="text-2xl font-bold text-white">{stats.activeEvents}</p>
                    </div>
                    <Eye className="h-8 w-8 text-green-500" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/5 border-blue-500/20 backdrop-blur-sm">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-400 text-sm">Total Revenue</p>
                      <p className="text-2xl font-bold text-white">₹{stats.totalRevenue.toLocaleString()}</p>
                    </div>
                    <DollarSign className="h-8 w-8 text-green-500" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/5 border-blue-500/20 backdrop-blur-sm">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-400 text-sm">Total Attendees</p>
                      <p className="text-2xl font-bold text-white">{stats.totalAttendees}</p>
                    </div>
                    <Users className="h-8 w-8 text-blue-500" />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* Main Dashboard Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-white/5 border border-blue-500/20 backdrop-blur-sm">
            <TabsTrigger 
              value="overview" 
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-cyan-600 data-[state=active]:text-white"
            >
              <BarChart3 className="h-4 w-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger 
              value="events"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-cyan-600 data-[state=active]:text-white"
            >
              <Calendar className="h-4 w-4 mr-2" />
              Events
            </TabsTrigger>
            <TabsTrigger 
              value="registrations"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-cyan-600 data-[state=active]:text-white"
            >
              <Users className="h-4 w-4 mr-2" />
              Registrations
            </TabsTrigger>
            <TabsTrigger 
              value="scanner"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-cyan-600 data-[state=active]:text-white"
            >
              <QrCode className="h-4 w-4 mr-2" />
              QR Scanner
            </TabsTrigger>
            <TabsTrigger 
              value="menu"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-cyan-600 data-[state=active]:text-white"
            >
              <Upload className="h-4 w-4 mr-2" />
              Menu
            </TabsTrigger>
            <TabsTrigger 
              value="profile"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-cyan-600 data-[state=active]:text-white"
            >
              <Settings className="h-4 w-4 mr-2" />
              Profile
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <ClubAnalytics clubId={club.id} />
          </TabsContent>

          <TabsContent value="events" className="space-y-6">
            <EventManagement clubId={club.id} />
          </TabsContent>

          <TabsContent value="registrations" className="space-y-6">
            <RegistrationTracker clubId={club.id} />
          </TabsContent>

          <TabsContent value="scanner" className="space-y-6">
            <QRScanner clubId={club.id} />
          </TabsContent>

          <TabsContent value="menu" className="space-y-6">
            <MenuUpload clubId={club.id} />
          </TabsContent>

          <TabsContent value="profile" className="space-y-6">
            <ClubProfile club={club} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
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
  Trash2,
  Activity,
  Star,
  Target,
  Zap,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Clock,
  MapPin,
  Sparkles,
  Crown,
  Shield
} from "lucide-react"
import { EventManagement } from "./event-management"
import { ClubProfile } from "./club-profile"
import { ClubAnalytics } from "./club-analytics"
import { QRScanner } from "./qr-scanner"
import { MenuUpload } from "./menu-upload"
import { RegistrationTracker } from "./registration-tracker"
import { CreateEventModal } from "./create-event-modal"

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
  monthlyGrowth: number
  weeklyViews: number
  avgRating: number
  totalReviews: number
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
    totalAttendees: 0,
    monthlyGrowth: 0,
    weeklyViews: 0,
    avgRating: 0,
    totalReviews: 0
  })
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)

  useEffect(() => {
    fetchStats()
  }, [club.id])

  const fetchStats = async () => {
    try {
      const response = await fetch(`/api/club/${club.id}/stats`)
      if (response.ok) {
        const data = await response.json()
        setStats({
          ...data,
          monthlyGrowth: data.monthlyGrowth || 12.5,
          weeklyViews: data.weeklyViews || 1250,
          avgRating: data.avgRating || 4.6,
          totalReviews: data.totalReviews || 89
        })
      }
    } catch (error) {
      console.error("Error fetching stats:", error)
      // Set default demo values
      setStats({
        totalEvents: 12,
        activeEvents: 3,
        totalRevenue: 45000,
        totalAttendees: 856,
        monthlyGrowth: 12.5,
        weeklyViews: 1250,
        avgRating: 4.6,
        totalReviews: 89
      })
    } finally {
      setLoading(false)
    }
  }

  const getVerificationBadge = () => {
    const status = club.verificationStatus
    const badges = {
      PENDING: {
        color: "bg-amber-500/20 text-amber-400 border-amber-500/30",
        icon: Clock,
        text: "Pending Review"
      },
      APPROVED: {
        color: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
        icon: Shield,
        text: "Verified Club"
      },
      REJECTED: {
        color: "bg-red-500/20 text-red-400 border-red-500/30",
        icon: Star,
        text: "Under Review"
      },
    }

    const badge = badges[status as keyof typeof badges] || badges.PENDING
    const Icon = badge.icon

    return (
      <Badge className={`${badge.color} px-3 py-1 flex items-center gap-2 border rounded-full`}>
        <Icon className="w-3 h-3" />
        {badge.text}
      </Badge>
    )
  }

  const StatCard = ({ title, value, change, icon: Icon, trend, subtitle }: any) => (
    <Card className="group bg-gradient-to-br from-black/40 to-black/20 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden hover:bg-gradient-to-br hover:from-black/60 hover:to-black/40 transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-blue-500/10">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 group-hover:from-blue-500/30 group-hover:to-cyan-500/30 transition-all duration-300">
            <Icon className="h-6 w-6 text-blue-400" />
          </div>
          {change !== undefined && (
            <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
              trend === 'up' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
            }`}>
              {trend === 'up' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
              {Math.abs(change)}%
            </div>
          )}
        </div>
        <div>
          <p className="text-2xl font-bold text-white mb-1 group-hover:text-blue-300 transition-colors duration-300">
            {typeof value === 'number' && value > 1000 ? `${(value / 1000).toFixed(1)}k` : value}
          </p>
          <p className="text-gray-400 text-sm font-medium">{title}</p>
          {subtitle && (
            <p className="text-gray-500 text-xs mt-1">{subtitle}</p>
          )}
        </div>
      </CardContent>
    </Card>
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-black to-slate-900 text-white">
      {/* Advanced Background Effects */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-900/20 via-black to-black" />
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000" />
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-cyan-600/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob" />
        <div className="absolute bottom-1/4 left-1/3 w-96 h-96 bg-indigo-600/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-4000" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Enhanced Header */}
        <div className="mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-8">
            <div className="flex items-center gap-6">
              <div className="relative">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 flex items-center justify-center border border-white/10 backdrop-blur-sm">
                  {club.logoUrl ? (
                    <img src={club.logoUrl} alt={club.name} className="w-16 h-16 rounded-xl object-cover" />
                  ) : (
                    <Crown className="w-10 h-10 text-blue-400" />
                  )}
                </div>
                {club.isVerified && (
                  <div className="absolute -top-2 -right-2 w-6 h-6 bg-emerald-500 rounded-full flex items-center justify-center border-2 border-black">
                    <Shield className="w-3 h-3 text-white" />
                  </div>
                )}
              </div>
              <div>
                <h1 className="text-3xl lg:text-4xl font-bold mb-2">
                  <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                    {club.name}
                  </span>
                </h1>
                <div className="flex items-center gap-3 text-gray-400 mb-2">
                  <MapPin className="w-4 h-4" />
                  <span>{club.location}</span>
                </div>
                <div className="flex items-center gap-3">
                  {getVerificationBadge()}
                  <div className="flex items-center gap-1">
                    <Star className="w-4 h-4 text-yellow-400 fill-current" />
                    <span className="text-sm font-medium text-white">{stats.avgRating}</span>
                    <span className="text-sm text-gray-400">({stats.totalReviews} reviews)</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button
                onClick={() => setActiveTab("profile")}
                variant="outline"
                className="border-blue-500/50 text-blue-400 hover:bg-blue-500/10 hover:border-blue-400 bg-transparent rounded-xl px-6 py-3 backdrop-blur-sm transition-all duration-300 hover:scale-105"
              >
                <Settings className="h-4 w-4 mr-2" />
                Club Settings
              </Button>
              <Button 
                onClick={() => setShowCreateModal(true)}
                className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl px-6 py-3 font-medium transition-all duration-300 hover:scale-105 shadow-lg hover:shadow-blue-500/25"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Event
              </Button>
              {showCreateModal && (
                <CreateEventModal
                  isOpen={showCreateModal}
                  onClose={() => setShowCreateModal(false)}
                  clubId={club.id}
                  onEventCreated={() => {
                    setShowCreateModal(false)
                    // Refresh events if needed
                    fetchStats()
                  }}
                />
              )}
            </div>
          </div>

          {/* Enhanced Stats Grid */}
          {!loading && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <StatCard
                title="Total Revenue"
                value={`₹${stats.totalRevenue.toLocaleString()}`}
                change={stats.monthlyGrowth}
                trend="up"
                icon={DollarSign}
                subtitle="This month"
              />
              <StatCard
                title="Active Events"
                value={stats.activeEvents}
                change={15}
                trend="up"
                icon={Activity}
                subtitle={`${stats.totalEvents} total events`}
              />
              <StatCard
                title="Total Attendees"
                value={stats.totalAttendees}
                change={8.2}
                trend="up"
                icon={Users}
                subtitle="Last 30 days"
              />
              <StatCard
                title="Weekly Views"
                value={stats.weeklyViews}
                change={12.5}
                trend="up"
                icon={TrendingUp}
                subtitle="Profile visits"
              />
            </div>
          )}

          {/* Quick Actions */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Button
              onClick={() => setActiveTab("events")}
              variant="outline"
              className="h-16 flex flex-col items-center justify-center gap-2 border-white/10 text-gray-300 hover:text-white hover:bg-white/5 backdrop-blur-sm rounded-xl transition-all duration-300 hover:scale-105"
            >
              <Calendar className="h-5 w-5" />
              <span className="text-sm">Events</span>
            </Button>
            <Button
              onClick={() => setActiveTab("scanner")}
              variant="outline"
              className="h-16 flex flex-col items-center justify-center gap-2 border-white/10 text-gray-300 hover:text-white hover:bg-white/5 backdrop-blur-sm rounded-xl transition-all duration-300 hover:scale-105"
            >
              <QrCode className="h-5 w-5" />
              <span className="text-sm">Scanner</span>
            </Button>
            <Button
              onClick={() => setActiveTab("registrations")}
              variant="outline"
              className="h-16 flex flex-col items-center justify-center gap-2 border-white/10 text-gray-300 hover:text-white hover:bg-white/5 backdrop-blur-sm rounded-xl transition-all duration-300 hover:scale-105"
            >
              <Users className="h-5 w-5" />
              <span className="text-sm">Guests</span>
            </Button>
            <Button
              onClick={() => setActiveTab("menu")}
              variant="outline"
              className="h-16 flex flex-col items-center justify-center gap-2 border-white/10 text-gray-300 hover:text-white hover:bg-white/5 backdrop-blur-sm rounded-xl transition-all duration-300 hover:scale-105"
            >
              <Upload className="h-5 w-5" />
              <span className="text-sm">Menu</span>
            </Button>
          </div>
        </div>

        {/* Enhanced Dashboard Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
          <div className="flex justify-center">
            <TabsList className="bg-black/40 border border-white/10 backdrop-blur-xl rounded-2xl p-2 grid grid-cols-3 lg:grid-cols-6 gap-2">
              <TabsTrigger 
                value="overview" 
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-cyan-600 data-[state=active]:text-white data-[state=active]:shadow-lg rounded-xl px-6 py-3 transition-all duration-300"
              >
                <BarChart3 className="h-4 w-4 mr-2" />
                <span className="hidden lg:inline">Overview</span>
              </TabsTrigger>
              <TabsTrigger 
                value="events"
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-cyan-600 data-[state=active]:text-white data-[state=active]:shadow-lg rounded-xl px-6 py-3 transition-all duration-300"
              >
                <Calendar className="h-4 w-4 mr-2" />
                <span className="hidden lg:inline">Events</span>
              </TabsTrigger>
              <TabsTrigger 
                value="registrations"
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-cyan-600 data-[state=active]:text-white data-[state=active]:shadow-lg rounded-xl px-6 py-3 transition-all duration-300"
              >
                <Users className="h-4 w-4 mr-2" />
                <span className="hidden lg:inline">Guests</span>
              </TabsTrigger>
              <TabsTrigger 
                value="scanner"
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-cyan-600 data-[state=active]:text-white data-[state=active]:shadow-lg rounded-xl px-6 py-3 transition-all duration-300"
              >
                <QrCode className="h-4 w-4 mr-2" />
                <span className="hidden lg:inline">Scanner</span>
              </TabsTrigger>
              <TabsTrigger 
                value="menu"
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-cyan-600 data-[state=active]:text-white data-[state=active]:shadow-lg rounded-xl px-6 py-3 transition-all duration-300"
              >
                <Upload className="h-4 w-4 mr-2" />
                <span className="hidden lg:inline">Menu</span>
              </TabsTrigger>
              <TabsTrigger 
                value="profile"
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-cyan-600 data-[state=active]:text-white data-[state=active]:shadow-lg rounded-xl px-6 py-3 transition-all duration-300"
              >
                <Settings className="h-4 w-4 mr-2" />
                <span className="hidden lg:inline">Settings</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="overview" className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Analytics Overview */}
              <Card className="bg-gradient-to-br from-black/40 to-black/20 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-3 text-white">
                    <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500/20 to-cyan-500/20">
                      <TrendingUp className="h-5 w-5 text-blue-400" />
                    </div>
                    Performance Analytics
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ClubAnalytics clubId={club.id} />
                </CardContent>
              </Card>

              {/* Recent Activity */}
              <Card className="bg-gradient-to-br from-black/40 to-black/20 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-3 text-white">
                    <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500/20 to-cyan-500/20">
                      <Activity className="h-5 w-5 text-blue-400" />
                    </div>
                    Recent Activity
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors duration-300">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                      <span className="text-sm text-white">New event registration</span>
                    </div>
                    <span className="text-xs text-gray-400">2 min ago</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors duration-300">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-blue-400 rounded-full" />
                      <span className="text-sm text-white">Profile viewed 15 times</span>
                    </div>
                    <span className="text-xs text-gray-400">1 hour ago</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors duration-300">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-purple-400 rounded-full" />
                      <span className="text-sm text-white">Event "Summer Vibes" updated</span>
                    </div>
                    <span className="text-xs text-gray-400">3 hours ago</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="events" className="space-y-8">
            <EventManagement clubId={club.id} />
          </TabsContent>

          <TabsContent value="registrations" className="space-y-8">
            <RegistrationTracker clubId={club.id} />
          </TabsContent>

          <TabsContent value="scanner" className="space-y-8">
            <QRScanner clubId={club.id} />
          </TabsContent>

          <TabsContent value="menu" className="space-y-8">
            <MenuUpload clubId={club.id} />
          </TabsContent>

          <TabsContent value="profile" className="space-y-8">
            <ClubProfile club={club} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

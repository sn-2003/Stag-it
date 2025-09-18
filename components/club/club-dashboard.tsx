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
  Activity,
  Star,
  Clock,
  MapPin,
  Shield,
  CreditCard,
  Image as ImageIcon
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
    } catch {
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
        className: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30",
        text: "Pending Review"
      },
      APPROVED: {
        className: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30",
        text: "Verified Club"
      },
      REJECTED: {
        className: "bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30",
        text: "Under Review"
      },
    } as const

    const badge = badges[status as keyof typeof badges] || badges.PENDING

    return (
      <Badge className={`px-2.5 py-0.5 rounded-full ${badge.className}`}>{badge.text}</Badge>
    )
  }

  const StatCard = ({ title, value, icon: Icon }: { title: string; value: string | number; icon: any }) => (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-semibold mt-1">{value}</p>
          </div>
          <div className="p-2 rounded-md bg-muted/30">
            <Icon className="h-5 w-5 text-muted-foreground" />
          </div>
        </div>
      </CardContent>
    </Card>
  )

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-lg bg-muted flex items-center justify-center overflow-hidden">
              {club.logoUrl ? (
                <img src={club.logoUrl} alt={club.name} className="w-full h-full object-cover" />
              ) : (
                <Shield className="w-6 h-6 text-muted-foreground" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl md:text-2xl font-semibold">{club.name}</h1>
                {getVerificationBadge()}
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                <MapPin className="w-4 h-4" />
                <span>{club.location}</span>
                <span className="mx-2">•</span>
                <Star className="w-4 h-4 text-yellow-500" />
                <span>{stats.avgRating} ({stats.totalReviews})</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setActiveTab("profile")}> 
              <Settings className="h-4 w-4 mr-2" /> Club Settings
            </Button>
            <Button variant="outline" onClick={() => window.location.href = `/club/dashboard/${club.id}/gallery`}>
              <ImageIcon className="h-4 w-4 mr-2" /> Gallery
            </Button>
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="h-4 w-4 mr-2" /> Create Event
            </Button>
            {showCreateModal && (
              <CreateEventModal
                isOpen={showCreateModal}
                onClose={() => setShowCreateModal(false)}
                clubId={club.id}
                onEventCreated={() => { setShowCreateModal(false); fetchStats() }}
              />
            )}
          </div>
        </div>

        {/* Stats */}
        {!loading && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <StatCard title="Total Revenue" value={`₹${stats.totalRevenue.toLocaleString()}`} icon={DollarSign} />
            <StatCard title="Active Events" value={stats.activeEvents} icon={Activity} />
            <StatCard title="Attendees" value={stats.totalAttendees} icon={Users} />
            <StatCard title="Weekly Views" value={stats.weeklyViews} icon={TrendingUp} />
          </div>
        )}

        {/* Quick actions */}
        <Card className="mb-6">
          <CardContent className="p-3">
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => setActiveTab("events")}>
                <Calendar className="h-4 w-4 mr-2" /> Events
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setActiveTab("scanner")}>
                <QrCode className="h-4 w-4 mr-2" /> Scanner
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setActiveTab("registrations")}>
                <Users className="h-4 w-4 mr-2" /> Guests
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setActiveTab("menu")}>
                <Upload className="h-4 w-4 mr-2" /> Menu
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setActiveTab("payments")}>
                <CreditCard className="h-4 w-4 mr-2" /> Payments
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setActiveTab("analytics")}>
                <BarChart3 className="h-4 w-4 mr-2" /> Analytics
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" /> Overview
            </TabsTrigger>
            <TabsTrigger value="events" className="flex items-center gap-2">
              <Calendar className="h-4 w-4" /> Events
              <Badge variant="secondary" className="ml-1">{stats.totalEvents}</Badge>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <Activity className="h-4 w-4" /> Analytics
            </TabsTrigger>
            <TabsTrigger value="scanner" className="flex items-center gap-2">
              <QrCode className="h-4 w-4" /> Scanner
            </TabsTrigger>
            <TabsTrigger value="registrations" className="flex items-center gap-2">
              <Users className="h-4 w-4" /> Guests
            </TabsTrigger>
            <TabsTrigger value="menu" className="flex items-center gap-2">
              <Upload className="h-4 w-4" /> Menu
            </TabsTrigger>
            <TabsTrigger value="payments" className="flex items-center gap-2">
              <CreditCard className="h-4 w-4" /> Payments
            </TabsTrigger>
            <TabsTrigger value="profile" className="flex items-center gap-2">
              <Settings className="h-4 w-4" /> Profile
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-muted-foreground" />
                    Performance Analytics
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ClubAnalytics clubId={club.id} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-muted-foreground" />
                    Recent Activity
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex items-center justify-between p-3 rounded-md bg-muted/30">
                    <span>New event registration</span>
                    <span className="text-muted-foreground">2 min ago</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-md bg-muted/30">
                    <span>Profile viewed 15 times</span>
                    <span className="text-muted-foreground">1 hour ago</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-md bg-muted/30">
                    <span>Event "Summer Vibes" updated</span>
                    <span className="text-muted-foreground">3 hours ago</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="events" className="space-y-4">
            <EventManagement clubId={club.id} />
          </TabsContent>

          <TabsContent value="analytics" className="space-y-4">
            <ClubAnalytics clubId={club.id} />
          </TabsContent>

          <TabsContent value="scanner" className="space-y-4">
            <QRScanner clubId={club.id} />
          </TabsContent>

          <TabsContent value="registrations" className="space-y-4">
            <RegistrationTracker clubId={club.id} />
          </TabsContent>

          <TabsContent value="menu" className="space-y-4">
            <MenuUpload clubId={club.id} />
          </TabsContent>

          <TabsContent value="payments" className="space-y-4">
          </TabsContent>

          <TabsContent value="profile" className="space-y-4">
            <ClubProfile club={club} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

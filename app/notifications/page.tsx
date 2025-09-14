"use client"

import { useState, useEffect } from "react"
import { Bell, Check, CheckCheck, Trash2, Filter } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useToast } from "@/hooks/use-toast"
import { NotificationDropdown } from "@/components/notifications/notification-dropdown"

interface Notification {
  id: string
  title: string
  message: string
  type: "INFO" | "SUCCESS" | "WARNING" | "ERROR" | "EVENT_REMINDER" | "MATCH_REQUEST" | "MATCH_CONFIRMED" | "PAYMENT_SUCCESS" | "PAYMENT_FAILED"
  isRead: boolean
  metadata?: any
  createdAt: string
  updatedAt: string
}

interface NotificationsResponse {
  notifications: Notification[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
  unreadCount: number
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalNotifications, setTotalNotifications] = useState(0)
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all")
  const [searchTerm, setSearchTerm] = useState("")
  const { toast } = useToast()

  const fetchNotifications = async (page = 1, filterType: "all" | "unread" | "read" = "all") => {
    try {
      setLoading(true)
      const unreadOnly = filterType === "unread"
      const readOnly = filterType === "read"
      
      let url = `/api/notifications?page=${page}&limit=20`
      if (unreadOnly) url += "&unreadOnly=true"
      
      const response = await fetch(url)
      if (response.ok) {
        const data: NotificationsResponse = await response.json()
        
        let filteredNotifications = data.notifications
        
        // Apply read filter if needed
        if (readOnly) {
          filteredNotifications = data.notifications.filter(n => n.isRead)
        }
        
        // Apply search filter
        if (searchTerm) {
          filteredNotifications = filteredNotifications.filter(n => 
            n.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            n.message.toLowerCase().includes(searchTerm.toLowerCase())
          )
        }
        
        setNotifications(filteredNotifications)
        setTotalPages(data.pagination.pages)
        setTotalNotifications(data.pagination.total)
        setCurrentPage(page)
      }
    } catch (error) {
      console.error("Error fetching notifications:", error)
      toast({
        title: "Error",
        description: "Failed to load notifications",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const markAsRead = async (notificationId: string) => {
    try {
      const response = await fetch(`/api/notifications/${notificationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isRead: true })
      })
      
      if (response.ok) {
        setNotifications(prev => 
          prev.map(n => n.id === notificationId ? { ...n, isRead: true } : n)
        )
        toast({
          title: "Success",
          description: "Notification marked as read"
        })
      }
    } catch (error) {
      console.error("Error marking notification as read:", error)
    }
  }

  const markAllAsRead = async () => {
    try {
      const response = await fetch("/api/notifications/mark-all-read", {
        method: "POST"
      })
      
      if (response.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, isRead: true })))
        toast({
          title: "Success",
          description: "All notifications marked as read"
        })
      }
    } catch (error) {
      console.error("Error marking all as read:", error)
    }
  }

  const deleteNotification = async (notificationId: string) => {
    try {
      const response = await fetch(`/api/notifications/${notificationId}`, {
        method: "DELETE"
      })
      
      if (response.ok) {
        setNotifications(prev => prev.filter(n => n.id !== notificationId))
        setTotalNotifications(prev => Math.max(0, prev - 1))
        toast({
          title: "Success",
          description: "Notification deleted"
        })
      }
    } catch (error) {
      console.error("Error deleting notification:", error)
    }
  }

  useEffect(() => {
    fetchNotifications(currentPage, filter)
  }, [currentPage, filter])

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchNotifications(currentPage, filter)
    }, 500)

    return () => clearTimeout(timeoutId)
  }, [searchTerm])

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "SUCCESS":
      case "PAYMENT_SUCCESS":
        return "🎉"
      case "WARNING":
        return "⚠️"
      case "ERROR":
      case "PAYMENT_FAILED":
        return "❌"
      case "EVENT_REMINDER":
        return "📅"
      case "MATCH_REQUEST":
      case "MATCH_CONFIRMED":
        return "💝"
      default:
        return "ℹ️"
    }
  }

  const getNotificationColor = (type: string, isRead: boolean) => {
    if (isRead) return "bg-gray-900 border-gray-800"
    
    switch (type) {
      case "SUCCESS":
      case "PAYMENT_SUCCESS":
        return "bg-green-900/30 border-green-700"
      case "WARNING":
        return "bg-yellow-900/30 border-yellow-700"
      case "ERROR":
      case "PAYMENT_FAILED":
        return "bg-red-900/30 border-red-700"
      case "EVENT_REMINDER":
        return "bg-blue-900/30 border-blue-700"
      case "MATCH_REQUEST":
      case "MATCH_CONFIRMED":
        return "bg-pink-900/30 border-pink-700"
      default:
        return "bg-gray-800 border-gray-700"
    }
  }

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))
    
    if (diffInMinutes < 1) return "Just now"
    if (diffInMinutes < 60) return `${diffInMinutes} minutes ago`
    
    const diffInHours = Math.floor(diffInMinutes / 60)
    if (diffInHours < 24) return `${diffInHours} hours ago`
    
    const diffInDays = Math.floor(diffInHours / 24)
    if (diffInDays < 7) return `${diffInDays} days ago`
    
    return date.toLocaleDateString()
  }

  const unreadCount = notifications.filter(n => !n.isRead).length

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Bell className="w-6 h-6" />
          <h1 className="text-2xl font-bold">Notifications</h1>
          {unreadCount > 0 && (
            <Badge variant="destructive">{unreadCount} unread</Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          <NotificationDropdown />
          {unreadCount > 0 && (
            <Button onClick={markAllAsRead} variant="outline" size="sm">
              <CheckCheck className="w-4 h-4 mr-2" />
              Mark all read
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1">
          <Input
            placeholder="Search notifications..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-md"
          />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">
              <Filter className="w-4 h-4 mr-2" />
              {filter === "all" ? "All" : filter === "unread" ? "Unread" : "Read"}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={() => setFilter("all")}>
              All Notifications
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setFilter("unread")}>
              Unread Only
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setFilter("read")}>
              Read Only
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Notifications List */}
      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading notifications...</p>
          </div>
        ) : notifications.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <Bell className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No notifications</h3>
              <p className="text-gray-800">
                {filter === "unread" 
                  ? "You're all caught up! No unread notifications."
                  : filter === "read"
                  ? "No read notifications found."
                  : "You don't have any notifications yet."}
              </p>
            </CardContent>
          </Card>
        ) : (
          notifications.map((notification) => (
            <Card 
              key={notification.id} 
              className={`transition-all hover:shadow-md ${getNotificationColor(notification.type, notification.isRead)}`}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <span className="text-2xl">{getNotificationIcon(notification.type)}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className={`font-medium ${!notification.isRead ? "font-semibold" : ""}`}>
                          {notification.title}
                        </h3>
                        <p className="text-white mt-1">{notification.message}</p>
                        <p className="text-sm text-gray-400 mt-2">
                          {formatTimeAgo(notification.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        {!notification.isRead && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => markAsRead(notification.id)}
                            className="w-8 h-8 p-0"
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteNotification(notification.id)}
                          className="w-8 h-8 p-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
          >
            Previous
          </Button>
          <span className="flex items-center px-4 text-sm text-gray-600">
            Page {currentPage} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
          >
            Next
          </Button>
        </div>
      )}

      {/* Stats */}
      {totalNotifications > 0 && (
        <div className="mt-8 text-center text-sm text-gray-600">
          Showing {notifications.length} of {totalNotifications} notifications
        </div>
      )}
    </div>
  )
}

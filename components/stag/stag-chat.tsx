"use client"

import { useState, useEffect, useRef } from "react"
import { io, Socket } from "socket.io-client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useSession } from "next-auth/react"
import { 
  X, 
  Send, 
  MoreVertical, 
  UserX, 
  LogOut,
  MessageCircle,
  Star,
  MapPin
} from "lucide-react"
import Image from "next/image"
import { toast } from "sonner"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface ChatMessage {
  id: string
  message: string
  messageType: string
  senderId: string
  createdAt: string
  sender: {
    id: string
    name: string
    image?: string
  }
}

interface StagMatch {
  id: string
  status: string
  matchedAt: string
  girl: {
    id: string
    name: string
    image?: string
  }
  boy: {
    id: string
    name: string
    image?: string
  }
  request: {
    note?: string
    preferredClub?: {
      id: string
      name: string
      location: string
    }
  }
}

interface StagChatProps {
  match: StagMatch
  onClose: () => void
  onEndMatch: (matchId: string, reason?: string) => void
  onBlockUser: (matchId: string) => void
}

export function StagChat({ match, onClose, onEndMatch, onBlockUser }: StagChatProps) {
  const { data: session, status } = useSession()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Immediate session validation for critical chat functionality
  useEffect(() => {
    if (status === 'unauthenticated') {
      console.error('User not authenticated for chat')
      onClose()
    }
  }, [status, onClose])

  const isGirl = session?.user?.id === match.girl.id
  const otherUser = isGirl ? match.boy : match.girl

  useEffect(() => {
    const socket: Socket = io();

    fetchMessages();

    socket.on("connect", () => {
      console.log("Connected to socket server");
      socket.emit("joinMatch", match.id);
    });

    socket.on("newMessage", (message: ChatMessage) => {
      setMessages((prev) => [...prev, message]);
    });

    return () => {
      socket.disconnect();
    };
  }, [match.id]);

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const fetchMessages = async () => {
    try {
      const response = await fetch(`/api/stag/chat/${match.id}`)
      const data = await response.json()
      if (data.success) {
        setMessages(data.messages)
      }
    } catch (error) {
      console.error("Error fetching messages:", error)
    } finally {
      setLoading(false)
    }
  }

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim() || sending) return

    setSending(true)
    try {
      const response = await fetch(`/api/stag/chat/${match.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: newMessage.trim() })
      })

      const data = await response.json()
      if (data.success) {
        setNewMessage("")
      } else {
        toast.error("Failed to send message")
      }
    } catch (error) {
      console.error("Error sending message:", error)
      toast.error("Failed to send message")
    } finally {
      setSending(false)
    }
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit"
    })
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    if (date.toDateString() === today.toDateString()) {
      return "Today"
    } else if (date.toDateString() === yesterday.toDateString()) {
      return "Yesterday"
    } else {
      return date.toLocaleDateString()
    }
  }

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="bg-black/90 border-white/20 backdrop-blur-xl rounded-3xl overflow-hidden w-full max-w-2xl h-[80vh] flex flex-col">
        {/* Header */}
        <CardHeader className="flex-shrink-0 border-b border-white/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-pink-500/20 to-purple-500/20 rounded-full flex items-center justify-center border-2 border-white/20">
                <span className="text-white font-semibold text-lg">
                  {otherUser.name.charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <h3 className="text-white font-medium">{otherUser.name.charAt(0).toUpperCase()}</h3>
                {match.request.preferredClub && (
                  <div className="flex items-center gap-1 text-yellow-300 text-xs">
                    <Star className="w-3 h-3" />
                    <span>{match.request.preferredClub.name}</span>
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white">
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="bg-gray-900 border-gray-700">
                  <DropdownMenuItem 
                    onClick={() => onEndMatch(match.id, "User ended conversation")}
                    className="text-yellow-400 hover:text-yellow-300"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    End Match
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => onBlockUser(match.id)}
                    className="text-red-400 hover:text-red-300"
                  >
                    <UserX className="w-4 h-4 mr-2" />
                    Block User
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={onClose}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>

        {/* Messages */}
        <CardContent className="flex-1 overflow-hidden p-0">
          <div className="h-full flex flex-col">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {loading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600" />
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center py-8">
                  <MessageCircle className="w-12 h-12 text-gray-500 mx-auto mb-4" />
                  <p className="text-gray-400">No messages yet. Start the conversation!</p>
                  {match.request.note && (
                    <div className="mt-4 p-3 bg-white/5 rounded-lg">
                      <p className="text-gray-300 text-sm">
                        <span className="font-medium">{otherUser.name.charAt(0).toUpperCase()}'s note:</span>
                        <br />
                        "{match.request.note}"
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {messages.map((message, index) => {
                    const isOwnMessage = message.senderId === session?.user?.id
                    const showDate = index === 0 || 
                      formatDate(message.createdAt) !== formatDate(messages[index - 1].createdAt)

                    return (
                      <div key={message.id}>
                        {showDate && (
                          <div className="text-center my-4">
                            <span className="text-gray-500 text-xs bg-black/40 px-3 py-1 rounded-full">
                              {formatDate(message.createdAt)}
                            </span>
                          </div>
                        )}
                        
                        <div className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${
                            isOwnMessage 
                              ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white' 
                              : 'bg-white/10 text-gray-200'
                          }`}>
                            <p className="text-sm">{message.message}</p>
                            <p className={`text-xs mt-1 ${
                              isOwnMessage ? 'text-white/70' : 'text-gray-400'
                            }`}>
                              {formatTime(message.createdAt)}
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>

            {/* Message Input */}
            <div className="border-t border-white/10 p-4">
              <form onSubmit={sendMessage} className="flex gap-2">
                <Input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 bg-white/10 border-purple-500/50 text-white"
                  disabled={sending}
                  maxLength={500}
                />
                <Button
                  type="submit"
                  disabled={!newMessage.trim() || sending}
                  className="bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </form>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
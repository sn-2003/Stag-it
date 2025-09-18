"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Checkbox } from "@/components/ui/checkbox"
import { Slider } from "@/components/ui/slider"
import { useSession } from "next-auth/react"
import { Settings, Shield, Eye, EyeOff, Users, MapPin, Loader2 } from "lucide-react"
import { toast } from "sonner"
import StagmatchingPromptGuide from "./stagmatching-prompt-guide"

interface UserSettings {
  isMatchmakingEnabled: boolean
  minAge: number
  maxAge: number
  hideFullName: boolean
  hideContact: boolean
  hideLocation: boolean
  allowedClubIds: string[]
  blockedUserIds: string[]
}

interface StagSettingsProps {
  settings: UserSettings | null
  onSettingsUpdate: (settings: UserSettings) => void
}

export function StagSettings({ settings, onSettingsUpdate }: StagSettingsProps) {
  const { data: session } = useSession()
  const [loading, setLoading] = useState(false)
  const [clubs, setClubs] = useState<any[]>([])
  const [showPromptGuide, setShowPromptGuide] = useState(false)
  const [previousMatchmakingState, setPreviousMatchmakingState] = useState(false)
  const [formData, setFormData] = useState<UserSettings>(
    settings || {
      isMatchmakingEnabled: false,
      minAge: 18,
      maxAge: 35,
      hideFullName: true,
      hideContact: true,
      hideLocation: true,
      allowedClubIds: [],
      blockedUserIds: []
    }
  )

  // Get user gender from session data
  const user = session?.user as { gender?: string } | undefined
  const isGirl = user?.gender === 'FEMALE'

  const fetchClubs = useCallback(async () => {
    try {
      const response = await fetch('/api/clubs')
      const data = await response.json()
      if (Array.isArray(data)) {
        setClubs(data)
      }
    } catch (error) {
      console.error("Error fetching clubs:", error)
    }
  }, [])

  // Fetch clubs on component mount
  useEffect(() => {
    fetchClubs()
  }, [fetchClubs])

  // Track previous matchmaking state to detect when it's enabled for the first time
  useEffect(() => {
    if (settings) {
      setPreviousMatchmakingState(settings.isMatchmakingEnabled)
    }
  }, [settings])

  const handleSave = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/stag/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      const data = await response.json()
      if (data.success) {
        onSettingsUpdate(data.settings)
        toast.success("Settings saved successfully")
      } else {
        toast.error(data.error || "Failed to save settings")
      }
    } catch (error) {
      console.error("Error saving settings:", error)
      toast.error("Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  const toggleClub = (clubId: string) => {
    setFormData(prev => ({
      ...prev,
      allowedClubIds: prev.allowedClubIds.includes(clubId)
        ? prev.allowedClubIds.filter(id => id !== clubId)
        : [...prev.allowedClubIds, clubId]
    }))
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Settings className="w-5 h-5 text-pink-400" />
            Matchmaking Settings
          </CardTitle>
        </CardHeader>
        
        <CardContent className="space-y-8">
          {/* Enable/Disable Matchmaking */}
          <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
            <div>
              <h3 className="text-white font-medium">Enable Stag Matchmaking</h3>
              <p className="text-gray-400 text-sm">
                {isGirl 
                  ? "Allow boys to send you stag requests" 
                  : "Enable creating stag requests to find club partners"
                }
              </p>
            </div>
            <Switch
              checked={formData.isMatchmakingEnabled}
              onCheckedChange={async (checked) => {
                const wasPreviouslyDisabled = !previousMatchmakingState
                const newSettings = { ...formData, isMatchmakingEnabled: checked };
                setFormData(newSettings);
                try {
                  const response = await fetch('/api/stag/settings', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(newSettings)
                  });
                  const data = await response.json();
                  if (data.success) {
                    onSettingsUpdate(data.settings);
                    toast.success("Matchmaking " + (checked ? "enabled" : "disabled"));
                    
                    // Show prompt guide if enabling for the first time and user hasn't seen it before
                    if (checked && wasPreviouslyDisabled) {
                      const hasSeenStagmatchingGuide = localStorage.getItem('hasSeenStagmatchingGuide')
                      if (!hasSeenStagmatchingGuide) {
                        setShowPromptGuide(true)
                        localStorage.setItem('hasSeenStagmatchingGuide', 'true')
                      }
                    }
                  }
                } catch (error) {
                  console.error("Error updating settings:", error);
                  toast.error("Failed to update settings");
                  // Revert the UI if save fails
                  setFormData(prev => ({ ...prev, isMatchmakingEnabled: !checked }));
                }
              }}
              disabled={loading}
            />
          </div>

          {formData.isMatchmakingEnabled && (
            <>
              {/* Distance Settings */}

              {/* Age Range Settings */}
              <div className="space-y-4">
                <h3 className="text-white font-medium flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Age Range
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-gray-300">Minimum Age</Label>
                    <Input
                      type="number"
                      min="18"
                      max="100"
                      value={formData.minAge}
                      onChange={(e) => 
                        setFormData(prev => ({ ...prev, minAge: parseInt(e.target.value) || 18 }))
                      }
                      className="bg-white/10 border-purple-500/50 text-white"
                    />
                  </div>
                  <div>
                    <Label className="text-gray-300">Maximum Age</Label>
                    <Input
                      type="number"
                      min="18"
                      max="100"
                      value={formData.maxAge}
                      onChange={(e) => 
                        setFormData(prev => ({ ...prev, maxAge: parseInt(e.target.value) || 35 }))
                      }
                      className="bg-white/10 border-purple-500/50 text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Privacy Settings */}
              <div className="space-y-4">
                <h3 className="text-white font-medium flex items-center gap-2">
                  <Shield className="w-4 h-4" />
                  Privacy Settings
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                    <div>
                      <p className="text-white text-sm">Hide Full Name</p>
                      <p className="text-gray-400 text-xs">Show only first letter to matches</p>
                    </div>
                    <Switch
                      checked={formData.hideFullName}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, hideFullName: checked }))
                      }
                    />
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                    <div>
                      <p className="text-white text-sm">Hide Contact Info</p>
                      <p className="text-gray-400 text-xs">Keep phone/email private until matched</p>
                    </div>
                    <Switch
                      checked={formData.hideContact}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, hideContact: checked }))
                      }
                    />
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                    <div>
                      <p className="text-white text-sm">Hide Exact Location</p>
                      <p className="text-gray-400 text-xs">Show only approximate area</p>
                    </div>
                    <Switch
                      checked={formData.hideLocation}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, hideLocation: checked }))
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Club Preferences (Girls Only) */}
              {isGirl && (
                <div className="space-y-4">
                  <h3 className="text-white font-medium">Preferred Clubs</h3>
                  <p className="text-gray-400 text-sm">
                    Select clubs you're interested in. Leave empty to see all requests.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-48 overflow-y-auto">
                    {clubs.map((club) => (
                      <div key={club.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={`club-${club.id}`}
                          checked={formData.allowedClubIds.includes(club.id)}
                          onCheckedChange={() => toggleClub(club.id)}
                        />
                        <Label 
                          htmlFor={`club-${club.id}`} 
                          className="text-gray-300 text-sm cursor-pointer"
                        >
                          {club.name}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          <div className="flex justify-end pt-4">
            <Button
              onClick={handleSave}
              disabled={loading}
              className="bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 text-white px-8 py-3 rounded-xl font-medium transition-all duration-300 hover:scale-105"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Settings"
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
      
      {/* Stagmatching Prompt Guide */}
      {showPromptGuide && (
        <StagmatchingPromptGuide
          userName={session?.user?.name || undefined}
          isGirl={isGirl}
          onDismiss={() => setShowPromptGuide(false)}
        />
      )}
    </div>
  )
}
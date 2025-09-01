"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/components/ui/use-toast"
import { Loader2, CreditCard } from "lucide-react"

export function RazorpayIntegration({ clubId }: { clubId: string }) {
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isPaymentEnabled, setIsPaymentEnabled] = useState(false)
  const [apiKey, setApiKey] = useState("")
  const [apiSecret, setApiSecret] = useState("")
  const { toast } = useToast()

  useEffect(() => {
    const fetchPaymentSettings = async () => {
      try {
        const response = await fetch(`/api/clubs/${clubId}/payment-integration`)
        if (response.ok) {
          const data = await response.json()
          setIsPaymentEnabled(data.isPaymentEnabled || false)
          setApiKey(data.razorpayKeyId || "")
          setApiSecret(data.razorpayKeySecret ? "••••••••" : "")
        }
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to load payment settings",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }
    fetchPaymentSettings()
  }, [clubId, toast])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setIsSaving(true)
      const response = await fetch(`/api/clubs/${clubId}/payment-integration`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          razorpayKeyId: apiKey,
          razorpayKeySecret: apiSecret === "••••••••" ? undefined : apiSecret,
          isPaymentEnabled,
        }),
      })

      if (response.ok) {
        toast({ title: "Success", description: "Payment settings updated" })
        if (apiSecret && apiSecret !== "••••••••") setApiSecret("••••••••")
      } else {
        throw new Error("Failed to update payment settings")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update payment settings",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Razorpay Integration</h2>
        <p className="text-muted-foreground">
          Connect your Razorpay account to accept payments
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Payment Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium">Enable Payments</h3>
                <p className="text-sm text-muted-foreground">
                  {isPaymentEnabled ? "Payments enabled" : "Enable to accept payments"}
                </p>
              </div>
              <Switch
                checked={isPaymentEnabled}
                onCheckedChange={setIsPaymentEnabled}
                disabled={!apiKey || !apiSecret}
              />
            </div>

            <div className="space-y-2">
              <Label>Razorpay Key ID</Label>
              <Input
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="rzp_test_xxxxxxxxxxxxxx"
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Razorpay Key Secret</Label>
              <Input
                type="password"
                value={apiSecret}
                onChange={(e) => setApiSecret(e.target.value)}
                placeholder={apiSecret ? "••••••••" : ""}
                required={!apiKey}
              />
              {apiSecret === "••••••••" && (
                <p className="text-xs text-muted-foreground">
                  Leave blank to keep existing secret key
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}

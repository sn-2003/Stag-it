"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/components/ui/use-toast"
import { Loader2, CreditCard, ExternalLink } from "lucide-react"

export function RazorpayIntegration({ clubId }: { clubId: string }) {
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isPaymentEnabled, setIsPaymentEnabled] = useState(false)
  const [paymentLink, setPaymentLink] = useState("")
  const { toast } = useToast()

  useEffect(() => {
    const fetchPaymentSettings = async () => {
      try {
        const response = await fetch(`/api/clubs/${clubId}/payment-integration`)
        if (response.ok) {
          const data = await response.json()
          setIsPaymentEnabled(data.isPaymentEnabled || false)
          setPaymentLink(data.paymentLink || "")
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
          paymentLink,
          isPaymentEnabled,
        }),
      })

      if (response.ok) {
        toast({ 
          title: "Success", 
          description: "Payment settings updated successfully" 
        })
      } else {
        throw new Error("Failed to update payment settings")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update payment settings. Please try again.",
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
        <h2 className="text-2xl font-bold">Payment Integration</h2>
        <p className="text-muted-foreground">
          Add your Razorpay payment link to accept payments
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
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div>
                <h3 className="font-medium mb-2">Payment Link</h3>
                <div className="space-y-2">
                  <Input
                    value={paymentLink}
                    onChange={(e) => setPaymentLink(e.target.value)}
                    placeholder="https://rzp.io/i/XXXXXXXXXX"
                    required
                    type="url"
                  />
                  <p className="text-sm text-muted-foreground">
                    Create a payment link in your Razorpay dashboard and paste it here
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-1"
                    onClick={() => window.open('https://dashboard.razorpay.com/app/payment-links', '_blank')}
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Create Payment Link
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t">
                <div>
                  <h3 className="font-medium">Enable Payments</h3>
                  <p className="text-sm text-muted-foreground">
                    {isPaymentEnabled 
                      ? "Payments are currently enabled" 
                      : "Enable to start accepting payments"}
                  </p>
                </div>
                <Switch
                  checked={isPaymentEnabled}
                  onCheckedChange={setIsPaymentEnabled}
                  disabled={!paymentLink}
                />
              </div>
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

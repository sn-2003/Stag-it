"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/use-toast"
import { Loader2, CreditCard, ExternalLink, CheckCircle, XCircle } from "lucide-react"
import { useSearchParams } from 'next/navigation'

export function RazorpayIntegration({ clubId }: { clubId: string }) {
  const [isLoading, setIsLoading] = useState(true)
  const [isOauthSetupComplete, setIsOauthSetupComplete] = useState(false)
  const { toast } = useToast()
  const searchParams = useSearchParams()

  const fetchPaymentSettings = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/clubs/${clubId}/payment-integration`)
      if (response.ok) {
        const data = await response.json()
        setIsOauthSetupComplete(data.razorpayOauthSetupComplete || false)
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
  }, [clubId, toast]);

  useEffect(() => {
    const razorpayConnected = searchParams.get('razorpay_connected')
    if (razorpayConnected === 'true') {
      toast({
        title: "Success",
        description: "Your Razorpay account has been connected successfully.",
      })
      fetchPaymentSettings()
    }
  }, [searchParams, toast, fetchPaymentSettings])

  useEffect(() => {
    fetchPaymentSettings()
  }, [fetchPaymentSettings])

  const handleConnect = () => {
    window.location.href = `/api/auth/razorpay/connect?clubId=${clubId}`
  }
  
  const handleDisconnect = async () => {
    // Implement disconnect logic if needed
    toast({
        title: "Info",
        description: "Disconnect functionality is not yet implemented.",
    })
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
          Connect your Razorpay account to accept payments directly.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Razorpay Account
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isOauthSetupComplete ? (
            <div className="flex items-center justify-between p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-700">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-6 w-6 text-green-500" />
                <div>
                  <h3 className="font-medium">Razorpay Account Connected</h3>
                  <p className="text-sm text-muted-foreground">
                    You are all set to receive payments for your events.
                  </p>
                </div>
              </div>
              <Button variant="destructive" size="sm" onClick={handleDisconnect}>
                Disconnect
              </Button>
            </div>
          ) : (
            <div className="flex items-center justify-between p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-700">
              <div className="flex items-center gap-3">
                <XCircle className="h-6 w-6 text-amber-500" />
                <div>
                  <h3 className="font-medium">Razorpay Account Not Connected</h3>
                  <p className="text-sm text-muted-foreground">
                    Connect your account to start receiving payments.
                  </p>
                </div>
              </div>
              <Button onClick={handleConnect}>
                Connect with Razorpay
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

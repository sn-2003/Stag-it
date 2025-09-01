"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/components/ui/use-toast"
import { Loader2, AlertCircle } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

// Define the form schema with camelCase field names for the form
export const razorpayIntegrationSchema = z.object({
  razorpayKeyId: z.string().min(1, "Razorpay Key ID is required"),
  razorpayKeySecret: z.string().min(1, "Razorpay Key Secret is required"),
  razorpayWebhookSecret: z.string().optional(),
  isPaymentEnabled: z.boolean().default(false),
})

// Type for the form values
type RazorpayFormValues = z.infer<typeof razorpayIntegrationSchema>

interface RazorpayIntegrationFormProps {
  clubId: string
  initialData?: {
    razorpay_key_id?: string | null
    razorpay_key_secret?: string | null
    razorpay_webhook_secret?: string | null
    is_payment_enabled?: boolean | null
  }
  onSuccess?: () => void
}

export function RazorpayIntegrationForm({ clubId, initialData = {}, onSuccess }: RazorpayIntegrationFormProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const form = useForm<RazorpayFormValues>({
    resolver: zodResolver(razorpayIntegrationSchema),
    defaultValues: {
      razorpayKeyId: initialData.razorpay_key_id || "",
      razorpayKeySecret: initialData.razorpay_key_secret ? "********" : "",
      razorpayWebhookSecret: initialData.razorpay_webhook_secret ? "********" : "",
      isPaymentEnabled: initialData.is_payment_enabled || false,
    },
  })

  const onSubmit = async (data: z.infer<typeof razorpayIntegrationSchema>) => {
    try {
      setIsLoading(true)
      setError(null)

      const response = await fetch(`/api/clubs/${clubId}/payment-integration`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || "Failed to update payment integration")
      }

      toast({
        title: "Success",
        description: "Payment integration updated successfully",
        variant: "default"
      })

      onSuccess?.()
    } catch (error) {
      console.error("Error updating payment integration:", error)
      setError(error instanceof Error ? error.message : "An unknown error occurred")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="razorpayKeyId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Razorpay Key ID</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="rzp_test_xxxxxxxxxxxx" 
                      {...field} 
                      disabled={isLoading}
                      type="password"
                      autoComplete="off"
                    />
                  </FormControl>
                  <FormDescription>
                    Your Razorpay API Key ID (starts with 'rzp_test_' for test mode or 'rzp_live_' for live mode)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="razorpayKeySecret"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Razorpay Key Secret</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="••••••••••••••••••••••••" 
                      {...field} 
                      disabled={isLoading}
                      type="password"
                      autoComplete="off"
                    />
                  </FormControl>
                  <FormDescription>
                    Your Razorpay API Key Secret (keep this secure and never share it)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="razorpayWebhookSecret"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Webhook Secret (Optional)</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="••••••••••••••••••••••••" 
                      {...field} 
                      disabled={isLoading}
                      type="password"
                      value={field.value || ''}
                      autoComplete="off"
                    />
                  </FormControl>
                  <FormDescription>
                    Webhook secret for verifying Razorpay webhook events (recommended for production)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isPaymentEnabled"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Enable Payments</FormLabel>
                    <FormDescription>
                      {field.value 
                        ? "Payments are currently enabled for this club" 
                        : "Payments are currently disabled for this club"}
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={isLoading}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-medium">Webhook Configuration</h3>
            <div className="rounded-md bg-muted/50 p-4 text-sm">
              <p className="mb-2">For proper payment processing, please configure the following webhook URL in your Razorpay dashboard:</p>
              <code className="block p-2 bg-black/20 rounded text-xs break-all mb-2">
                {`${window.location.origin}/api/webhooks/razorpay`}
              </code>
              <p className="text-muted-foreground text-xs">
                Enable the following events: <strong>payment.captured</strong>, <strong>payment.failed</strong>
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}

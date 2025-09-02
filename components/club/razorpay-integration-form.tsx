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
import { Loader2, AlertCircle, ExternalLink as ExternalLinkIcon } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

// Define the form schema for payment link integration
export const razorpayIntegrationSchema = z.object({
  razorpayPaymentLink: z.string().url("Please enter a valid payment link").min(1, "Payment link is required"),
  isPaymentEnabled: z.boolean().default(false),
})

// Type for the form values
type RazorpayFormValues = z.infer<typeof razorpayIntegrationSchema>

interface RazorpayIntegrationFormProps {
  clubId: string
  initialData?: {
    razorpay_payment_link?: string | null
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
      razorpayPaymentLink: initialData?.razorpay_payment_link || "",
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
              name="razorpayPaymentLink"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Razorpay Payment Link</FormLabel>
                  <FormControl>
                    <div className="flex flex-col space-y-2">
                      <div className="flex space-x-2">
                        <Input 
                          placeholder="https://rzp.io/i/XXXXXXXXXX" 
                          type="url"
                          {...field} 
                          autoComplete="off"
                        />
                        <Button 
                          type="button" 
                          variant="outline" 
                          size="sm"
                          onClick={() => window.open('https://dashboard.razorpay.com/app/payment-links', '_blank')}
                        >
                          <ExternalLinkIcon className="h-4 w-4 mr-2" />
                          Create Link
                        </Button>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Create a payment link in your Razorpay dashboard and paste it here
                      </p>
                    </div>
                  </FormControl>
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
            <h3 className="text-sm font-medium">Payment Link Instructions</h3>
            <div className="rounded-md bg-muted/50 p-4 text-sm space-y-2">
              <p>1. Go to your <a href="https://dashboard.razorpay.com/app/payment-links" target="_blank" rel="noopener noreferrer" className="text-primary underline">Razorpay Payment Links</a> dashboard</p>
              <p>2. Create a new payment link or use an existing one</p>
              <p>3. Copy the payment link URL and paste it above</p>
              <p className="font-medium mt-2">Note: Make sure to set the correct amount and other details in your Razorpay payment link settings.</p>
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

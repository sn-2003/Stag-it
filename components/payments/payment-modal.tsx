"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { X, CreditCard, Smartphone, Wallet, Shield, CheckCircle, AlertCircle } from "lucide-react"
import { loadRazorpayScript, createRazorpayOrder, verifyPayment, type PaymentOptions } from "@/lib/payment"

interface TicketType {
  id: string
  name: string
  price: number
  description?: string
}

interface PaymentModalProps {
  event: any
  userProfile: any
  amount: number
  ticketType?: TicketType
  quantity?: number
  onSuccess: (paymentData: any) => void
  onClose: () => void
}

export default function PaymentModal({ 
  event, 
  userProfile, 
  amount, 
  ticketType, 
  quantity = 1, 
  onSuccess, 
  onClose 
}: PaymentModalProps) {
  const finalAmount = amount * (quantity || 1)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [paymentStep, setPaymentStep] = useState<"select" | "processing" | "success" | "failed">("select")

  const paymentMethods = [
    {
      id: "upi",
      name: "UPI",
      description: "Pay using Google Pay, PhonePe, Paytm",
      icon: <Smartphone className="w-6 h-6" />,
      popular: true,
    },
    {
      id: "card",
      name: "Credit/Debit Card",
      description: "Visa, Mastercard, RuPay",
      icon: <CreditCard className="w-6 h-6" />,
      popular: false,
    },
    {
      id: "wallet",
      name: "Wallets",
      description: "Paytm, Mobikwik, Amazon Pay",
      icon: <Wallet className="w-6 h-6" />,
      popular: false,
    },
  ]

  const handlePayment = async (method: string) => {
    setIsLoading(true)
    setError("")
    setPaymentStep("processing")

    try {
      // Load Razorpay script
      const scriptLoaded = await loadRazorpayScript()
      if (!scriptLoaded) {
        throw new Error("Failed to load payment gateway")
      }

      // Create order
      const orderData = await createRazorpayOrder(amount, event.id, userProfile.userId || userProfile.id)

      // Configure Razorpay options
      const options: PaymentOptions = {
        amount: amount * 100, // Convert to paise
        currency: "INR",
        orderId: orderData.id,
        name: "Stag-It",
        description: `Ticket for ${event.title}`,
        prefill: {
          name: userProfile.fullName || "",
          email: userProfile.email || "",
          contact: userProfile.phone || "",
        },
        theme: {
          color: "#ec4899", // Pink color matching the theme
        },
      }

      // Get Razorpay key from environment
      const razorpayKey = process.env.NEXT_PUBLIC_RAZORPAY_KEY
      
      if (!razorpayKey) {
        throw new Error("Payment gateway configuration error")
      }

      // Create Razorpay instance
      const razorpay = new window.Razorpay({
        key: razorpayKey,
        ...options,
        handler: async (response: any) => {
          try {
            // Verify payment
            const verificationResult = await verifyPayment(response, orderData.id)

            if (verificationResult.success) {
              setPaymentStep("success")
              setTimeout(() => {
                onSuccess(verificationResult)
              }, 2000)
            } else {
              throw new Error("Payment verification failed")
            }
          } catch (error: any) {
            console.error("Payment verification error:", error)
            setError(error.message || "Payment verification failed")
            setPaymentStep("failed")
          }
        },
        modal: {
          ondismiss: () => {
            setIsLoading(false)
            setPaymentStep("select")
          },
        },
      })

      // Open Razorpay checkout
      razorpay.open()
    } catch (error: any) {
      console.error("Payment error:", error)
      setError(error.message || "Payment failed. Please try again.")
      setPaymentStep("failed")
    } finally {
      setIsLoading(false)
    }
  }

  const renderPaymentStep = () => {
    switch (paymentStep) {
      case "processing":
        return (
          <div className="text-center py-8">
            <div className="w-16 h-16 border-4 border-pink-500/30 border-t-pink-500 rounded-full animate-spin mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">Processing Payment</h3>
            <p className="text-gray-400">Please complete the payment in the popup window</p>
          </div>
        )

      case "success":
        return (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">Payment Successful!</h3>
            <p className="text-gray-400">Your ticket has been confirmed. Redirecting...</p>
          </div>
        )

      case "failed":
        return (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">Payment Failed</h3>
            <p className="text-gray-400 mb-4">{error}</p>
            <Button
              onClick={() => {
                setPaymentStep("select")
                setError("")
              }}
              className="bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white"
            >
              Try Again
            </Button>
          </div>
        )

      default:
        return (
          <div className="space-y-6">
            {/* Payment Summary */}
            <div className="bg-white/5 rounded-lg p-4 border border-purple-500/20">
              <h3 className="text-white font-semibold mb-3">Payment Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-gray-300">
                  <span>
                    {event.title}
                    {ticketType?.name && ` (${ticketType.name})`}
                    {(quantity || 1) > 1 && ` × ${quantity}`}
                  </span>
                  <span>₹{finalAmount}</span>
                </div>
                <div className="flex justify-between text-gray-300">
                  <span>Processing Fee</span>
                  <span>₹0</span>
                </div>
                <div className="border-t border-purple-500/20 pt-2 mt-2">
                  <div className="flex justify-between text-white font-semibold text-base">
                    <span>Total Amount</span>
                    <span>₹{finalAmount}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Methods */}
            <div className="space-y-3">
              <h3 className="text-white font-semibold">Choose Payment Method</h3>
              {paymentMethods.map((method) => (
                <button
                  key={method.id}
                  onClick={() => handlePayment(method.id)}
                  disabled={isLoading}
                  className="w-full p-4 bg-white/5 border border-purple-500/20 rounded-lg hover:bg-white/10 transition-all duration-300 text-left group disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="flex items-center gap-4">
                    <div className="text-purple-400 group-hover:text-pink-400 transition-colors duration-300">
                      {method.icon}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-white font-medium">{method.name}</span>
                        {method.popular && (
                          <span className="px-2 py-1 bg-pink-500 text-white text-xs rounded-full">Popular</span>
                        )}
                      </div>
                      <p className="text-gray-400 text-sm">{method.description}</p>
                    </div>
                    <CreditCard className="w-5 h-5 text-gray-400 group-hover:text-white transition-colors duration-300" />
                  </div>
                </button>
              ))}
            </div>

            {/* Security Notice */}
            <div className="flex items-center gap-2 text-sm text-gray-400 bg-white/5 rounded-lg p-3">
              <Shield className="w-4 h-4 text-green-400" />
              <span>Your payment is secured with 256-bit SSL encryption</span>
            </div>
          </div>
        )
    }
  }

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="bg-white/10 border-purple-500/30 backdrop-blur-md max-w-md w-full">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-white">Complete Payment</CardTitle>
          {paymentStep === "select" && (
            <Button variant="ghost" size="sm" onClick={onClose} className="text-gray-400 hover:text-white">
              <X className="w-4 h-4" />
            </Button>
          )}
        </CardHeader>
        <CardContent>{renderPaymentStep()}</CardContent>
      </Card>
    </div>
  )
}

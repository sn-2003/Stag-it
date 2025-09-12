"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { X, CreditCard, Smartphone, Wallet, Shield, CheckCircle, AlertCircle, Loader2, MessageCircle } from "lucide-react"
import { initializePhonePePayment, redirectToPhonePeCheckout } from "@/lib/phonepe-payment"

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
      if (!ticketType) {
        throw new Error("Ticket type is required");
      }

      // Always use the event's payment method regardless of the method parameter
      if (event.paymentMethod === 'WHATSAPP') {
        // Handle WhatsApp payment flow
        const whatsappNumber = event.whatsappNumber || event.club?.phone;
        if (!whatsappNumber) {
          throw new Error("No WhatsApp number available for this event");
        }

        // Create a payment record
        const response = await fetch('/api/payments/create-whatsapp-payment', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            eventId: event.id,
            userId: userProfile.userId || userProfile.id,
            tickets: [{
              ticketTypeId: ticketType.id,
              quantity,
              price: ticketType.price
            }],
            userProfile: {
              name: userProfile.fullName || "",
              email: userProfile.email || "",
              phone: userProfile.phone || "",
            },
          }),
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.message || "Failed to create WhatsApp payment");
        }

        const { paymentId } = await response.json();
        
        // Format WhatsApp message
        const message = encodeURIComponent(
          `Hi, I would like to book ${quantity} ${ticketType.name} ticket(s) for ${event.title}.\n` +
          `Total Amount: ₹${ticketType.price * quantity}\n` +
          `Name: ${userProfile.fullName || 'Not provided'}\n` +
          `Email: ${userProfile.email || 'Not provided'}\n` +
          `Phone: ${userProfile.phone || 'Not provided'}`
        );
        
        // Open WhatsApp with pre-filled message
        window.open(`https://wa.me/${whatsappNumber}?text=${message}`, '_blank');
        
        // Mark as success since we can't track WhatsApp payments automatically
        setPaymentStep("success");
        onSuccess({ id: paymentId, status: 'PENDING' });
        
      } else {
        // Handle PhonePe payment flow
        const phonePeResponse = await initializePhonePePayment({
          amount: finalAmount,
          eventId: event.id,
          userId: userProfile.userId || userProfile.id,
          tickets: [{
            ticketTypeId: ticketType.id,
            quantity
          }],
        });

        if (!phonePeResponse.success || !phonePeResponse.data?.redirectUrl) {
          throw new Error(phonePeResponse.error || "Failed to initialize PhonePe payment");
        }

        // Redirect to PhonePe checkout
        redirectToPhonePeCheckout(phonePeResponse.data.redirectUrl);
        
        // Poll for payment completion
        const checkPayment = async () => {
          try {
            const response = await fetch(`/api/payments/check-status?eventId=${event.id}&userId=${userProfile.userId || userProfile.id}`);
            if (response.ok) {
              const data = await response.json();
              if (data.status === 'success') {
                setPaymentStep("success");
                onSuccess(data.payment);
                return true;
              } else if (data.status === 'failed') {
                setError(data.error || "Payment failed");
                setPaymentStep("failed");
                return true;
              }
            }
            return false;
          } catch (error) {
            console.error("Error checking payment status:", error);
            return false;
          }
        };

        // Check every 5 seconds for payment completion
        const interval = setInterval(async () => {
          const isComplete = await checkPayment();
          if (isComplete) {
            clearInterval(interval);
          }
        }, 5000);

        // Stop checking after 30 minutes
        setTimeout(() => {
          clearInterval(interval);
        }, 30 * 60 * 1000);
      }
    } catch (error: any) {
      console.error("Payment error:", error);
      setError(error.message || "Failed to process payment");
      setPaymentStep("failed");
    } finally {
      setIsLoading(false);
    }
  }

  const renderPaymentStep = () => {
    // If payment method is WhatsApp, skip directly to WhatsApp flow
    if (event.paymentMethod === 'WHATSAPP' && paymentStep === 'select') {
      handlePayment('whatsapp');
    }
    
    switch (paymentStep) {
      case "processing":
        return (
          <div className="text-center py-8">
            {event.paymentMethod === 'WHATSAPP' ? (
              <>
                <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <MessageCircle className="w-8 h-8 text-green-400" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">Contacting via WhatsApp</h3>
                <p className="text-gray-400 mb-4">Please complete your booking by messaging us on WhatsApp</p>
                <p className="text-sm text-gray-500">If you weren't redirected, please check your browser's popup settings</p>
              </>
            ) : (
              <>
                <div className="w-16 h-16 border-4 border-pink-500/30 border-t-pink-500 rounded-full animate-spin mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">Processing Payment</h3>
                <p className="text-gray-400">Please complete the payment in the popup window</p>
              </>
            )}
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
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Complete Your Payment</h3>
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-muted/50">
                <p className="font-medium mb-2">Order Summary</p>
                <div className="flex justify-between text-sm text-muted-foreground mb-2">
                  <span>Ticket Type</span>
                  <span>{ticketType?.name || 'General Admission'}</span>
                </div>
                {quantity > 1 && (
                  <div className="flex justify-between text-sm text-muted-foreground mb-2">
                    <span>Quantity</span>
                    <span>{quantity}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm text-muted-foreground mb-2">
                  <span>Amount</span>
                  <span>₹{finalAmount}</span>
                </div>
                <div className="border-t pt-3 mt-3">
                  <div className="flex justify-between font-medium">
                    <span>Total Amount</span>
                    <span>₹{finalAmount}</span>
                  </div>
                </div>
              </div>

              {event.paymentMethod === 'WHATSAPP' ? (
                <Button 
                  onClick={() => handlePayment('whatsapp')} 
                  className="w-full bg-green-600 hover:bg-green-700"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Preparing...
                    </>
                  ) : (
                    <>
                      <MessageCircle className="w-4 h-4 mr-2" />
                      Contact via WhatsApp
                    </>
                  )}
                </Button>
              ) : (
                <Button 
                  onClick={() => handlePayment('checkout')} 
                  className="w-full"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    'Proceed to Payment'
                  )}
                </Button>
              )}
              
              {event.paymentMethod === 'WHATSAPP' ? (
                <div className="flex items-center justify-center text-xs text-muted-foreground">
                  <Shield className="h-4 w-4 mr-2 text-green-500" />
                  Secure booking via WhatsApp
                </div>
              ) : (
                <div className="flex items-center justify-center text-xs text-muted-foreground">
                  <Shield className="h-4 w-4 mr-2" />
                  Secure payment powered by PhonePe
                </div>
              )}
              <div className="flex items-center gap-2 text-sm text-gray-400 bg-white/5 rounded-lg p-3">
                <Shield className="w-4 h-4 text-green-400" />
                <span>Your payment is secured with 256-bit SSL encryption</span>
              </div>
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

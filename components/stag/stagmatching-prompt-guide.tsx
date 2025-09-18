"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Sparkles,
  Users,
  Heart,
  X,
  CheckCircle,
  Star,
  ArrowRight,
  MapPin,
  Calendar,
  MessageCircle,
  Shield,
  Settings
} from "lucide-react"
import Link from "next/link"

interface StagmatchingPromptGuideProps {
  userName?: string
  isGirl?: boolean
  onDismiss: () => void
}

export default function StagmatchingPromptGuide({ userName, isGirl = false, onDismiss }: StagmatchingPromptGuideProps) {
  const [currentStep, setCurrentStep] = useState(0)
  const [isVisible, setIsVisible] = useState(true)

  const steps = isGirl ? [
    {
      title: "Stag Matchmaking Enabled! 🎉",
      description: `Hey ${userName || 'there'}! You've just enabled stag matchmaking. Get ready to meet amazing stag partners!`,
      icon: Sparkles,
      tips: [
        "Boys can now send you stag requests for events",
        "You'll receive notifications when someone shows interest",
        "Review profiles and accept requests that match your vibe"
      ]
    },
    {
      title: "Review Stag Requests",
      description: "Browse through stag requests from verified users.",
      icon: Users,
      tips: [
        "Check each person's profile, photos, and preferences",
        "Look at their preferred events and clubs",
        "See if your music tastes and event styles match"
      ]
    },
    {
      title: "Make Your Choice",
      description: "Accept or decline requests based on your preferences.",
      icon: Heart,
      tips: [
        "Swipe right or click the heart to accept a request",
        "Swipe left or click the X to decline",
        "Take your time - there's no pressure to accept immediately"
      ]
    },
    {
      title: "Chat and Plan",
      description: "Once you accept a request, start chatting and plan your night!",
      icon: MessageCircle,
      tips: [
        "Use the built-in chat to coordinate details",
        "Discuss meeting points, timing, and expectations",
        "Build rapport before the event for a better experience"
      ]
    },
    {
      title: "Privacy & Safety",
      description: "Your privacy and safety are our top priorities.",
      icon: Shield,
      tips: [
        "Your contact info stays private until you're comfortable",
        "Report any inappropriate behavior immediately",
        "Meet in public places and let friends know your plans"
      ]
    }
  ] : [
    {
      title: "Stag Matchmaking Enabled! 🎉",
      description: `Hey ${userName || 'there'}! You've just enabled stag matchmaking. Time to find your perfect club partner!`,
      icon: Sparkles,
      tips: [
        "You can now create stag requests for upcoming events",
        "Girls will see your profile and can accept your requests",
        "Get matched with verified users who share your interests"
      ]
    },
    {
      title: "Create Your Request",
      description: "Set up your stag request with event details and preferences.",
      icon: Calendar,
      tips: [
        "Choose the event and club you're interested in",
        "Add a note about what you're looking for",
        "Set your age range and other preferences"
      ]
    },
    {
      title: "Complete Your Profile",
      description: "Make your profile stand out to increase your chances.",
      icon: Star,
      tips: [
        "Add clear, recent photos of yourself",
        "Fill out your bio and interests honestly",
        "Specify your music preferences and event style"
      ]
    },
    {
      title: "Get Matched",
      description: "Wait for girls to accept your request and start the conversation!",
      icon: Heart,
      tips: [
        "You'll receive notifications when someone accepts",
        "Start chatting right away to build connection",
        "Be respectful and clear about your expectations"
      ]
    },
    {
      title: "Plan Your Night",
      description: "Coordinate with your match and get ready for an amazing time!",
      icon: MapPin,
      tips: [
        "Discuss meeting arrangements and timing",
        "Share contact details when you're comfortable",
        "Have backup plans and stay safe throughout the night"
      ]
    }
  ]

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1)
    } else {
      handleDismiss()
    }
  }

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleDismiss = () => {
    setIsVisible(false)
    setTimeout(() => {
      onDismiss()
    }, 300) // Wait for animation to complete
  }

  const currentStepData = steps[currentStep]
  const IconComponent = currentStepData.icon

  if (!isVisible) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className={`transform transition-all duration-300 ${isVisible ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`}>
        <Card className="bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900 border-purple-500/30 backdrop-blur-xl rounded-3xl shadow-2xl max-w-md w-full mx-4 relative overflow-hidden">
          {/* Animated Background */}
          <div className="absolute inset-0 z-0">
            <div className="absolute top-0 left-0 w-32 h-32 bg-purple-600/20 rounded-full filter blur-3xl animate-pulse" />
            <div className="absolute bottom-0 right-0 w-32 h-32 bg-pink-600/20 rounded-full filter blur-3xl animate-pulse animation-delay-2000" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          </div>

          {/* Close Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDismiss}
            className="absolute top-4 right-4 z-20 text-gray-400 hover:text-white hover:bg-white/10 backdrop-blur-sm rounded-full p-2 transition-all duration-300"
          >
            <X className="w-4 h-4" />
          </Button>

          <CardContent className="p-8 relative z-10">
            {/* Progress Indicator */}
            <div className="flex justify-center mb-6">
              <div className="flex gap-2">
                {steps.map((_, index) => (
                  <div
                    key={index}
                    className={`w-2 h-2 rounded-full transition-all duration-300 ${
                      index === currentStep
                        ? "bg-purple-500 w-8"
                        : index < currentStep
                        ? "bg-purple-400"
                        : "bg-gray-600"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Icon */}
            <div className="flex justify-center mb-6">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full blur-lg opacity-50 animate-pulse" />
                <div className="relative bg-gradient-to-r from-purple-600 to-pink-600 p-4 rounded-full">
                  <IconComponent className="w-8 h-8 text-white" />
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="text-center mb-8">
              <h3 className="text-2xl font-bold text-white mb-3">
                {currentStepData.title}
              </h3>
              <p className="text-gray-300 text-lg leading-relaxed">
                {currentStepData.description}
              </p>
            </div>

            {/* Tips */}
            <div className="space-y-3 mb-8">
              {currentStepData.tips.map((tip, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 p-3 bg-white/5 backdrop-blur-sm rounded-xl border border-white/10"
                >
                  <CheckCircle className="w-5 h-5 text-purple-400 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-300 text-sm leading-relaxed">{tip}</span>
                </div>
              ))}
            </div>

            {/* Navigation */}
            <div className="flex gap-3">
              {currentStep > 0 && (
                <Button
                  variant="outline"
                  onClick={handlePrevious}
                  className="flex-1 border-purple-500/30 text-purple-400 hover:bg-purple-500/10 hover:border-purple-400 bg-transparent rounded-xl py-3 transition-all duration-300"
                >
                  Previous
                </Button>
              )}
              <Button
                onClick={handleNext}
                className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-xl py-3 font-medium transition-all duration-300 hover:scale-105 shadow-lg hover:shadow-purple-500/25"
              >
                {currentStep === steps.length - 1 ? "Get Started" : "Next"}
                {currentStep < steps.length - 1 && <ArrowRight className="w-4 h-4 ml-2" />}
              </Button>
            </div>

            {/* Skip Link */}
            {currentStep < steps.length - 1 && (
              <div className="text-center mt-4">
                <button
                  onClick={handleDismiss}
                  className="text-gray-400 hover:text-gray-300 text-sm transition-colors duration-300"
                >
                  Skip tutorial
                </button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

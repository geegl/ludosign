"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { X } from "lucide-react"

export function CookieConsent() {
  const [showConsent, setShowConsent] = useState(false)

  useEffect(() => {
    const consent = localStorage.getItem("ludosign-cookie-consent")
    if (!consent) {
      setShowConsent(true)
    }
  }, [])

  const acceptCookies = () => {
    localStorage.setItem("ludosign-cookie-consent", "accepted")
    setShowConsent(false)
  }

  const declineCookies = () => {
    localStorage.setItem("ludosign-cookie-consent", "declined")
    setShowConsent(false)
  }

  if (!showConsent) return null

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 md:left-auto md:right-4 md:max-w-md">
      <Card className="shadow-lg">
        <CardContent className="p-4">
          <div className="flex justify-between items-start mb-3">
            <h3 className="font-semibold text-sm">Cookie Consent</h3>
            <Button variant="ghost" size="sm" onClick={declineCookies} className="h-6 w-6 p-0">
              <X className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-sm text-muted-foreground mb-4">
            We use cookies to enhance your experience and analyze site usage. By continuing, you consent to our use of
            cookies in accordance with our{" "}
            <a href="/privacy-policy" className="text-primary hover:underline">
              Privacy Policy
            </a>
            .
          </p>
          <div className="flex gap-2">
            <Button onClick={acceptCookies} size="sm" className="flex-1">
              Accept All
            </Button>
            <Button onClick={declineCookies} variant="outline" size="sm" className="flex-1 bg-transparent">
              Decline
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

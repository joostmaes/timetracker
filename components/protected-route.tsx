"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const [isClient, setIsClient] = useState(false)
  const [shouldRedirect, setShouldRedirect] = useState(false)

  // This ensures we only run client-side code after hydration
  useEffect(() => {
    setIsClient(true)
  }, [])

  useEffect(() => {
    // Only redirect if we're on the client and not loading and no user
    if (isClient && !isLoading && !user) {
      setShouldRedirect(true)
    }
  }, [user, isLoading, router, isClient])

  useEffect(() => {
    if (shouldRedirect) {
      router.push("/auth/login")
    }
  }, [shouldRedirect, router])

  // During SSR or before hydration, render children to avoid hydration mismatch
  if (!isClient) {
    return <>{children}</>
  }

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-center">
          <div className="h-12 w-12 rounded-full border-t-2 border-b-2 border-primary mx-auto animate-spin"></div>
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  // If we're on the client and not authenticated, show a message while redirecting
  if (!user) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Redirecting to login...</p>
        </div>
      </div>
    )
  }

  // If we're authenticated, render the children
  return <>{children}</>
}

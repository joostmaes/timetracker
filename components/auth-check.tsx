"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { getSupabaseClient } from "@/lib/supabase"

export function AuthCheck() {
  const { user, session, isLoading } = useAuth()
  const [supabaseSession, setSupabaseSession] = useState<any>(null)
  const [isClient, setIsClient] = useState(false)
  const [isChecking, setIsChecking] = useState(true)

  // This ensures we only run client-side code after hydration
  useEffect(() => {
    setIsClient(true)
  }, [])

  useEffect(() => {
    if (!isClient) return

    async function checkSession() {
      try {
        setIsChecking(true)
        const supabase = getSupabaseClient()
        const { data } = await supabase.auth.getSession()
        setSupabaseSession(data.session)
      } catch (error) {
        console.error("Error checking session:", error)
      } finally {
        setIsChecking(false)
      }
    }

    checkSession()
  }, [isClient])

  if (!isClient || isLoading || isChecking) {
    return <div className="text-sm text-muted-foreground">Checking authentication...</div>
  }

  return (
    <div className="text-sm">
      <div>Auth Context: {user ? `Logged in as ${user.email}` : "Not logged in"}</div>
      <div>Supabase Direct: {supabaseSession ? `Session active` : "No active session"}</div>
    </div>
  )
}

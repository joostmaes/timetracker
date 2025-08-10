"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import type { Session, User } from "@supabase/supabase-js"
import { getSupabaseClient } from "./supabase"

interface AuthContextType {
  user: User | null
  session: Session | null
  isLoading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isClient, setIsClient] = useState(false)
  const router = useRouter()

  // Mark when we're on the client side
  useEffect(() => {
    setIsClient(true)
  }, [])

  useEffect(() => {
    // Only run this effect on the client side
    if (!isClient) return

    // Get initial session
    const getInitialSession = async () => {
      try {
        setIsLoading(true)
        const supabase = getSupabaseClient()

        // Try to get the session, but handle any errors gracefully
        try {
          const { data } = await supabase.auth.getSession()
          setSession(data.session)
          setUser(data.session?.user ?? null)
        } catch (error) {
          console.error("Error getting session:", error)
          // Don't throw, just continue with null session/user
        }
      } finally {
        setIsLoading(false)
      }
    }

    getInitialSession()

    try {
      // Listen for auth changes
      const supabase = getSupabaseClient()
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        setSession(session)
        setUser(session?.user ?? null)
      })

      return () => {
        try {
          subscription.unsubscribe()
        } catch (error) {
          console.error("Error unsubscribing:", error)
        }
      }
    } catch (error) {
      console.error("Error setting up auth listener:", error)
      return () => {}
    }
  }, [isClient])

  const signIn = async (email: string, password: string) => {
    if (!isClient) throw new Error("Cannot sign in during server rendering")

    setIsLoading(true)
    try {
      const supabase = getSupabaseClient()
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      router.push("/")
    } catch (error) {
      console.error("Error signing in:", error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const signUp = async (email: string, password: string) => {
    if (!isClient) throw new Error("Cannot sign up during server rendering")

    setIsLoading(true)
    try {
      const supabase = getSupabaseClient()
      const { error } = await supabase.auth.signUp({ email, password })
      if (error) throw error
      router.push("/auth/verify")
    } catch (error) {
      console.error("Error signing up:", error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const signOut = async () => {
    if (!isClient) throw new Error("Cannot sign out during server rendering")

    setIsLoading(true)
    try {
      const supabase = getSupabaseClient()
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      router.push("/auth/login")
    } catch (error) {
      console.error("Error signing out:", error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthContext.Provider value={{ user, session, isLoading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}

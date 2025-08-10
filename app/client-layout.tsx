"use client"

import type React from "react"
import { Inter } from "next/font/google"
import Link from "next/link"
import { Clock, BarChart3, Users, FolderKanban, Plus, History } from "lucide-react"
import { useEffect, useState } from "react"

import { ThemeProvider } from "@/components/theme-provider"
import { Button } from "@/components/ui/button"
import { Providers } from "./providers"
import { UserProfile } from "@/components/user-profile"
import "./globals.css"

const inter = Inter({ subsets: ["latin"] })

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const [isClient, setIsClient] = useState(false)

  // This ensures we only run client-side code after hydration
  useEffect(() => {
    setIsClient(true)
  }, [])

  return (
    <html lang="en">
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          <Providers>
            <div className="flex min-h-screen flex-col">
              <header className="border-b">
                <div className="container flex h-16 items-center px-4">
                  <Link href="/" className="flex items-center gap-2 font-semibold">
                    <Clock className="h-6 w-6" />
                    <span>Project Time Logger</span>
                  </Link>
                  <nav className="ml-auto flex gap-2 items-center">
                    <Link href="/">
                      <Button variant="ghost" size="sm">
                        <Plus className="mr-2 h-4 w-4" />
                        Log Time
                      </Button>
                    </Link>
                    <Link href="/clients">
                      <Button variant="ghost" size="sm">
                        <Users className="mr-2 h-4 w-4" />
                        Clients
                      </Button>
                    </Link>
                    <Link href="/projects">
                      <Button variant="ghost" size="sm">
                        <FolderKanban className="mr-2 h-4 w-4" />
                        Projects
                      </Button>
                    </Link>
                    <Link href="/time-logs">
                      <Button variant="ghost" size="sm">
                        <History className="mr-2 h-4 w-4" />
                        History
                      </Button>
                    </Link>
                    <Link href="/reports">
                      <Button variant="ghost" size="sm">
                        <BarChart3 className="mr-2 h-4 w-4" />
                        Reports
                      </Button>
                    </Link>
                    <div className="ml-4">{isClient && <UserProfile />}</div>
                  </nav>
                </div>
              </header>
              <main className="flex-1">{children}</main>
              <footer className="border-t py-4">
                <div className="container flex items-center justify-center">
                  <p className="text-sm text-muted-foreground">© 2024 Project Time Logger. All rights reserved.</p>
                </div>
              </footer>
            </div>
          </Providers>
        </ThemeProvider>
      </body>
    </html>
  )
}

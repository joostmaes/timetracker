"use client"

import Link from "next/link"
import { History } from "lucide-react"
import { useEffect, useState } from "react"
import { format } from "date-fns"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { QuickTimeEntry } from "@/components/quick-time-entry"
import { useData } from "@/lib/data-context"

export default function Home() {
  const [mounted, setMounted] = useState(false)
  const { timeLogs, getClientById, getProjectById } = useData()

  // This ensures we only run client-side code after hydration
  useEffect(() => {
    setMounted(true)
  }, [])

  // Get the last 5 time logs, sorted by date (newest first) - only after mounted
  const recentTimeLogs = mounted
    ? [...timeLogs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5)
    : []

  return (
    <div className="container mx-auto py-10">
      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Log Your Time</CardTitle>
              <CardDescription>Quickly log time for your projects</CardDescription>
            </CardHeader>
            <CardContent className="min-h-[400px]">
              {mounted ? (
                <QuickTimeEntry />
              ) : (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="h-8 w-8 animate-spin rounded-full border-t-2 border-b-2 border-primary mx-auto"></div>
                    <p className="mt-4 text-muted-foreground">Loading...</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        <div>
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Recent Time Logs</CardTitle>
              <CardDescription>Your last 5 time entries</CardDescription>
            </CardHeader>
            <CardContent className="min-h-[400px]">
              {!mounted ? (
                <div className="flex h-full items-center justify-center">
                  <div className="text-center">
                    <div className="h-6 w-6 animate-spin rounded-full border-t-2 border-b-2 border-primary mx-auto"></div>
                    <p className="mt-2 text-sm text-muted-foreground">Loading...</p>
                  </div>
                </div>
              ) : recentTimeLogs.length === 0 ? (
                <div className="flex h-full items-center justify-center">
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">No time logs yet</p>
                    <p className="text-xs text-muted-foreground mt-1">Start by logging your first entry</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentTimeLogs.map((timeLog) => {
                    const client = getClientById(timeLog.clientId)
                    const project = getProjectById(timeLog.projectId)
                    return (
                      <div key={timeLog.id} className="border rounded-lg p-3 space-y-1">
                        <div className="flex justify-between items-start">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{client?.name || "Unknown Client"}</p>
                            <p className="text-xs text-muted-foreground truncate">
                              {project?.name || "Unknown Project"}
                            </p>
                          </div>
                          <div className="text-right ml-2">
                            <p className="text-sm font-medium">{timeLog.hours}h</p>
                            <p className="text-xs text-muted-foreground">{format(new Date(timeLog.date), "MMM d")}</p>
                          </div>
                        </div>
                        {timeLog.description && (
                          <p className="text-xs text-muted-foreground truncate" title={timeLog.description}>
                            {timeLog.description}
                          </p>
                        )}
                        <div className="flex justify-between items-center">
                          <span
                            className={`text-xs px-2 py-1 rounded-full ${
                              timeLog.billable !== false ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {timeLog.billable !== false ? "Billable" : "Non-billable"}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                  <div className="pt-2">
                    <Link href="/time-logs" className="w-full">
                      <Button variant="outline" size="sm" className="w-full bg-transparent">
                        <History className="mr-2 h-3 w-3" />
                        View All History
                      </Button>
                    </Link>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

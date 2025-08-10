import type React from "react"
import { ProtectedRoute } from "@/components/protected-route"

export default function TimeLogsLayout({ children }: { children: React.ReactNode }) {
  return <ProtectedRoute>{children}</ProtectedRoute>
}

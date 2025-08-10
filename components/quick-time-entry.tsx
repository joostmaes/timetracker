"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Clock } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { useData } from "@/lib/data-context"
import { validateForm, hasErrors, commonRules, type ValidationErrors } from "@/lib/validation"
import { cn } from "@/lib/utils"

export function QuickTimeEntry() {
  const { clients, projects, addTimeLog, getClientById, getProjectById, getProjectsByClientId } = useData()
  const { toast } = useToast()
  const [mounted, setMounted] = useState(false)
  const [availableProjects, setAvailableProjects] = useState<typeof projects>([])
  const [formData, setFormData] = useState({
    clientId: "",
    projectId: "",
    date: "",
    hours: 0,
    description: "",
    billable: true,
  })
  const [errors, setErrors] = useState<ValidationErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Set mounted state and initialize date after hydration
  useEffect(() => {
    setMounted(true)
    setFormData((prev) => ({
      ...prev,
      date: new Date().toISOString().split("T")[0],
    }))
  }, [])

  // Filter to only show active clients that have at least one active project
  const availableClients = mounted
    ? clients.filter((client) => {
        // Client must be active
        if (!client.active) return false

        // Client must have at least one active project
        const clientProjects = getProjectsByClientId(client.id)
        return clientProjects.length > 0
      })
    : []

  // Validation rules
  const validationRules = {
    clientId: {
      required: true,
      custom: (value: string) => {
        if (!value) return "Please select a client"
        return null
      },
    },
    projectId: {
      required: true,
      custom: (value: string) => {
        if (!value) return "Please select a project"
        return null
      },
    },
    date: {
      required: true,
      custom: (value: string) => {
        if (!value) return "Please select a date"
        const selectedDate = new Date(value)
        const today = new Date()
        if (selectedDate > today) {
          return "Date cannot be in the future"
        }
        return null
      },
    },
    hours: {
      required: true,
      ...commonRules.hours,
    },
    description: {
      maxLength: 500,
    },
  }

  const validateFormData = () => {
    const newErrors = validateForm(formData, validationRules)
    setErrors(newErrors)
    return !hasErrors(newErrors)
  }

  const handleFormChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }))
    }
  }

  const handleClientChange = (clientId: string) => {
    setFormData({ ...formData, clientId, projectId: "" })
    setAvailableProjects(getProjectsByClientId(clientId))
    handleFormChange("clientId", clientId)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateFormData()) {
      return
    }

    setIsSubmitting(true)
    try {
      await addTimeLog({
        clientId: formData.clientId,
        projectId: formData.projectId,
        date: formData.date,
        hours: formData.hours,
        description: formData.description.trim(),
        billable: formData.billable,
      })

      // Keep the same client and project selected for faster consecutive entries
      const currentClientId = formData.clientId
      const currentProjectId = formData.projectId

      setFormData({
        clientId: currentClientId,
        projectId: currentProjectId,
        date: new Date().toISOString().split("T")[0],
        hours: 0,
        description: "",
        billable: true,
      })

      setErrors({})

      toast({
        title: "Success",
        description: "Time log added successfully",
      })
    } catch (error) {
      console.error("Error adding time log:", error)
      toast({
        title: "Error",
        description: "Failed to add time log. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Show loading state until mounted
  if (!mounted) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-t-2 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading form...</p>
        </div>
      </div>
    )
  }

  // Show message if no clients have active projects
  if (availableClients.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center space-y-4">
          <div className="text-muted-foreground">
            <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-medium">No Active Projects Available</h3>
            <p className="text-sm mt-2">You need at least one active client with active projects to log time.</p>
            <p className="text-sm text-muted-foreground mt-1">
              Create a client and project first, or activate existing ones.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="clientId">Client</Label>
            <Select value={formData.clientId} onValueChange={handleClientChange}>
              <SelectTrigger className={cn(errors.clientId && "border-destructive focus-visible:ring-destructive")}>
                <SelectValue placeholder="Select a client" />
              </SelectTrigger>
              <SelectContent>
                {availableClients.map((client) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.clientId && (
              <p className="text-sm text-destructive font-medium" role="alert">
                {errors.clientId}
              </p>
            )}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="projectId">Project</Label>
            <Select
              value={formData.projectId}
              onValueChange={(value) => handleFormChange("projectId", value)}
              disabled={!formData.clientId}
            >
              <SelectTrigger className={cn(errors.projectId && "border-destructive focus-visible:ring-destructive")}>
                <SelectValue placeholder="Select a project" />
              </SelectTrigger>
              <SelectContent>
                {availableProjects.map((project) => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.projectId && (
              <p className="text-sm text-destructive font-medium" role="alert">
                {errors.projectId}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              type="date"
              value={formData.date}
              onChange={(e) => handleFormChange("date", e.target.value)}
              className={cn(errors.date && "border-destructive focus-visible:ring-destructive")}
            />
            {errors.date && (
              <p className="text-sm text-destructive font-medium" role="alert">
                {errors.date}
              </p>
            )}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="hours">Hours</Label>
            <Input
              id="hours"
              type="number"
              step="0.25"
              value={formData.hours || ""}
              onChange={(e) => handleFormChange("hours", Number.parseFloat(e.target.value) || 0)}
              placeholder="Enter hours worked"
              className={cn(errors.hours && "border-destructive focus-visible:ring-destructive")}
            />
            {errors.hours && (
              <p className="text-sm text-destructive font-medium" role="alert">
                {errors.hours}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="description">Description (Optional)</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => handleFormChange("description", e.target.value)}
            placeholder="Enter a description of the work done"
            className={cn(errors.description && "border-destructive focus-visible:ring-destructive")}
          />
          {errors.description && (
            <p className="text-sm text-destructive font-medium" role="alert">
              {errors.description}
            </p>
          )}
        </div>

        <div className="flex items-center space-x-2">
          <Checkbox
            id="billable"
            checked={formData.billable}
            onCheckedChange={(checked) => handleFormChange("billable", checked === true)}
          />
          <label
            htmlFor="billable"
            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
          >
            Billable time
          </label>
        </div>

        <Button className="w-full" type="submit" disabled={isSubmitting}>
          <Clock className="mr-2 h-4 w-4" />
          {isSubmitting ? "Logging Time..." : "Log Time"}
        </Button>
      </div>
    </form>
  )
}

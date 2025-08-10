"use client"

import { useState } from "react"
import { Pencil, Trash2, Search } from "lucide-react"
import { format } from "date-fns"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { useData, type TimeLog } from "@/lib/data-context"
import { Checkbox } from "@/components/ui/checkbox"
import { validateForm, hasErrors, commonRules, type ValidationErrors } from "@/lib/validation"

export default function TimeLogsPage() {
  const {
    clients,
    projects,
    timeLogs,
    addTimeLog,
    updateTimeLog,
    deleteTimeLog,
    getClientById,
    getProjectById,
    getProjectsByClientId,
  } = useData()
  const { toast } = useToast()
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [currentTimeLog, setCurrentTimeLog] = useState<TimeLog | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [formData, setFormData] = useState({
    clientId: "",
    projectId: "",
    date: new Date().toISOString().split("T")[0],
    hours: 0,
    description: "",
    billable: true,
  })
  const [availableProjects, setAvailableProjects] = useState<typeof projects>([])
  const [errors, setErrors] = useState<ValidationErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Validation rules for time log form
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
        const oneYearAgo = new Date()
        oneYearAgo.setFullYear(today.getFullYear() - 1)

        if (selectedDate > today) {
          return "Date cannot be in the future"
        }
        if (selectedDate < oneYearAgo) {
          return "Date cannot be more than a year ago"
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
      custom: (value: string) => {
        if (value && value.length > 500) {
          return "Description must be less than 500 characters"
        }
        return null
      },
    },
  }

  const validateFormData = () => {
    const newErrors = validateForm(formData, validationRules)
    setErrors(newErrors)
    return !hasErrors(newErrors)
  }

  const resetForm = () => {
    setFormData({
      clientId: "",
      projectId: "",
      date: new Date().toISOString().split("T")[0],
      hours: 0,
      description: "",
      billable: true,
    })
    setAvailableProjects([])
    setErrors({})
    setIsSubmitting(false)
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
  }

  const handleAddTimeLog = async () => {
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

      resetForm()
      setIsAddDialogOpen(false)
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

  const handleEditTimeLog = () => {
    if (!currentTimeLog) return
    if (!formData.clientId || !formData.projectId || !formData.date) {
      toast({
        title: "Error",
        description: "Client, project, and date are required",
        variant: "destructive",
      })
      return
    }

    if (formData.hours <= 0) {
      toast({
        title: "Error",
        description: "Hours must be greater than 0",
        variant: "destructive",
      })
      return
    }

    updateTimeLog(currentTimeLog.id, {
      clientId: formData.clientId,
      projectId: formData.projectId,
      date: formData.date,
      hours: formData.hours,
      description: formData.description,
      billable: formData.billable,
    })

    setFormData({
      clientId: "",
      projectId: "",
      date: new Date().toISOString().split("T")[0],
      hours: 0,
      description: "",
      billable: true,
    })
    setAvailableProjects([])
    setCurrentTimeLog(null)
    setIsEditDialogOpen(false)
    toast({
      title: "Success",
      description: "Time log updated successfully",
    })
  }

  const handleDeleteTimeLog = () => {
    if (!currentTimeLog) return

    deleteTimeLog(currentTimeLog.id)
    setCurrentTimeLog(null)
    setIsDeleteDialogOpen(false)
    toast({
      title: "Success",
      description: "Time log deleted successfully",
    })
  }

  const openEditDialog = (timeLog: TimeLog) => {
    setCurrentTimeLog(timeLog)
    const projectClientId = timeLog.clientId
    const clientProjects = getProjectsByClientId(projectClientId)

    setAvailableProjects(clientProjects)
    setFormData({
      clientId: timeLog.clientId,
      projectId: timeLog.projectId,
      date: timeLog.date,
      hours: timeLog.hours,
      description: timeLog.description,
      billable: timeLog.billable !== undefined ? timeLog.billable : true,
    })
    setIsEditDialogOpen(true)
  }

  const openDeleteDialog = (timeLog: TimeLog) => {
    setCurrentTimeLog(timeLog)
    setIsDeleteDialogOpen(true)
  }

  // Filter and search time logs
  const filterTimeLogs = () => {
    let filtered = [...timeLogs]

    // Apply search filter if search query exists
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim()
      filtered = filtered.filter((timeLog) => {
        const client = getClientById(timeLog.clientId)
        const project = getProjectById(timeLog.projectId)

        // Search across all relevant fields
        const searchableText = [
          format(new Date(timeLog.date), "MMM dd, yyyy"), // Formatted date
          timeLog.date, // Raw date
          client?.name || "",
          project?.name || "",
          timeLog.hours.toString(),
          timeLog.description || "",
          timeLog.billable !== false ? "billable" : "non-billable",
          timeLog.billable !== false ? "yes" : "no",
        ]
          .join(" ")
          .toLowerCase()

        return searchableText.includes(query)
      })
    }

    // Sort by date (newest first)
    return filtered.sort((a, b) => {
      return new Date(b.date).getTime() - new Date(a.date).getTime()
    })
  }

  const filteredTimeLogs = filterTimeLogs()

  return (
    <div className="container mx-auto py-10">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Time Logs</CardTitle>
            <CardDescription>Track time spent on your projects.</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {/* Search Input */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search time logs by date, client, project, hours, description, or billable status..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            {searchQuery && (
              <p className="text-sm text-muted-foreground mt-2">
                Found {filteredTimeLogs.length} result{filteredTimeLogs.length !== 1 ? "s" : ""} for "{searchQuery}"
              </p>
            )}
          </div>

          {timeLogs.length === 0 ? (
            <div className="flex h-40 items-center justify-center rounded-md border border-dashed">
              <p className="text-sm text-muted-foreground">No time logs found. Add a time log to get started.</p>
            </div>
          ) : filteredTimeLogs.length === 0 ? (
            <div className="flex h-40 items-center justify-center rounded-md border border-dashed">
              <div className="text-center">
                <p className="text-sm text-muted-foreground">No time logs match your search.</p>
                <Button variant="link" size="sm" onClick={() => setSearchQuery("")} className="mt-2 h-auto p-0">
                  Clear search
                </Button>
              </div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Hours</TableHead>
                  <TableHead>Billable</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTimeLogs.map((timeLog) => {
                  const client = getClientById(timeLog.clientId)
                  const project = getProjectById(timeLog.projectId)
                  return (
                    <TableRow key={timeLog.id}>
                      <TableCell>{format(new Date(timeLog.date), "MMM dd, yyyy")}</TableCell>
                      <TableCell>{client?.name || "Unknown Client"}</TableCell>
                      <TableCell>{project?.name || "Unknown Project"}</TableCell>
                      <TableCell>{timeLog.hours}</TableCell>
                      <TableCell>{timeLog.billable !== false ? "Yes" : "No"}</TableCell>
                      <TableCell className="max-w-xs truncate">{timeLog.description || "-"}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => openEditDialog(timeLog)}>
                          <Pencil className="h-4 w-4" />
                          <span className="sr-only">Edit</span>
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => openDeleteDialog(timeLog)}>
                          <Trash2 className="h-4 w-4" />
                          <span className="sr-only">Delete</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Time Log</DialogTitle>
            <DialogDescription>Update time log information.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-clientId">Client</Label>
              <Select value={formData.clientId} onValueChange={handleClientChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a client" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-projectId">Project</Label>
              <Select
                value={formData.projectId}
                onValueChange={(value) => setFormData({ ...formData, projectId: value })}
                disabled={!formData.clientId}
              >
                <SelectTrigger>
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
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-date">Date</Label>
              <Input
                id="edit-date"
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-hours">Hours</Label>
              <Input
                id="edit-hours"
                type="number"
                step="0.25"
                value={formData.hours}
                onChange={(e) => setFormData({ ...formData, hours: Number.parseFloat(e.target.value) || 0 })}
                placeholder="Enter hours worked"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-description">Description (Optional)</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Enter a description of the work done"
              />
            </div>
            <div className="flex items-center space-x-2 mt-4">
              <Checkbox
                id="edit-billable"
                checked={formData.billable}
                onCheckedChange={(checked) => setFormData({ ...formData, billable: checked === true })}
              />
              <label
                htmlFor="edit-billable"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                Billable time
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleEditTimeLog}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Time Log</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this time log? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteTimeLog}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

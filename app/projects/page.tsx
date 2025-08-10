"use client"

import { useState } from "react"
import { Plus, Pencil, Trash2 } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useToast } from "@/hooks/use-toast"
import { useData, type Project } from "@/lib/data-context"
import { FormInput, FormSelect } from "@/components/ui/form-field"
import { validateForm, hasErrors, type ValidationErrors } from "@/lib/validation"

export default function ProjectsPage() {
  const { clients, projects, addProject, updateProject, deleteProject, getClientById, timeLogs } = useData()
  const { toast } = useToast()
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [currentProject, setCurrentProject] = useState<Project | null>(null)
  const [formData, setFormData] = useState({
    clientId: "",
    name: "",
    hoursAvailable: 0,
    unlimitedHours: false,
    active: true,
  })

  const [errors, setErrors] = useState<ValidationErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Validation rules for project form
  const validationRules = {
    clientId: {
      required: true,
      custom: (value: string) => {
        if (!value) return "Please select a client"
        return null
      },
    },
    name: {
      required: true,
      minLength: 2,
      maxLength: 100,
      custom: (value: string) => {
        if (value && value.trim().length < 2) {
          return "Project name must be at least 2 characters"
        }
        // Check for duplicate names within the same client (only when we have a client selected)
        if (formData.clientId) {
          const existingProject = projects.find(
            (p) =>
              p.name.toLowerCase() === value.toLowerCase() &&
              p.clientId === formData.clientId &&
              p.id !== currentProject?.id,
          )
          if (existingProject) {
            return "A project with this name already exists for this client"
          }
        }
        return null
      },
    },
    hoursAvailable: {
      custom: (value: number) => {
        if (!formData.unlimitedHours && (value === undefined || value <= 0)) {
          return "Hours available must be greater than 0"
        }
        if (!formData.unlimitedHours && value > 10000) {
          return "Hours available seems too high"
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
    setFormData({ clientId: "", name: "", hoursAvailable: 0, unlimitedHours: false, active: true })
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

  const handleAddProject = async () => {
    if (!validateFormData()) {
      return
    }

    setIsSubmitting(true)
    try {
      await addProject({
        clientId: formData.clientId,
        name: formData.name.trim(),
        hoursAvailable: formData.unlimitedHours ? 0 : formData.hoursAvailable,
        unlimitedHours: formData.unlimitedHours,
        active: formData.active,
      })

      resetForm()
      setIsAddDialogOpen(false)
      toast({
        title: "Success",
        description: "Project added successfully",
      })
    } catch (error) {
      console.error("Error adding project:", error)
      toast({
        title: "Error",
        description: "Failed to add project. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEditProject = async () => {
    if (!currentProject || !validateFormData()) {
      return
    }

    setIsSubmitting(true)
    try {
      await updateProject(currentProject.id, {
        clientId: formData.clientId,
        name: formData.name.trim(),
        hoursAvailable: formData.hoursAvailable,
        unlimitedHours: formData.unlimitedHours,
        active: formData.active,
      })

      resetForm()
      setCurrentProject(null)
      setIsEditDialogOpen(false)
      toast({
        title: "Success",
        description: "Project updated successfully",
      })
    } catch (error) {
      console.error("Error updating project:", error)
      toast({
        title: "Error",
        description: "Failed to update project. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteProject = () => {
    if (!currentProject) return

    // Check if project has time logs
    const projectTimeLogs = timeLogs.filter((t) => t.projectId === currentProject.id)
    if (projectTimeLogs.length > 0) {
      toast({
        title: "Warning",
        description: `This will also delete ${projectTimeLogs.length} time log(s).`,
        variant: "destructive",
      })
    }

    deleteProject(currentProject.id)
    setCurrentProject(null)
    setIsDeleteDialogOpen(false)
    toast({
      title: "Success",
      description: "Project deleted successfully",
    })
  }

  const handleToggleActive = async (project: Project) => {
    try {
      await updateProject(project.id, {
        clientId: project.clientId,
        name: project.name,
        hoursAvailable: project.hoursAvailable,
        unlimitedHours: project.unlimitedHours,
        active: !project.active,
      })
      toast({
        title: "Success",
        description: `Project ${!project.active ? "activated" : "deactivated"} successfully`,
      })
    } catch (error) {
      console.error("Error updating project status:", error)
      toast({
        title: "Error",
        description: "Failed to update project status. Please try again.",
        variant: "destructive",
      })
    }
  }

  const openEditDialog = (project: Project) => {
    setCurrentProject(project)
    setFormData({
      clientId: project.clientId,
      name: project.name,
      hoursAvailable: project.hoursAvailable,
      unlimitedHours: project.unlimitedHours || false,
      active: project.active,
    })
    setIsEditDialogOpen(true)
  }

  const openDeleteDialog = (project: Project) => {
    setCurrentProject(project)
    setIsDeleteDialogOpen(true)
  }

  return (
    <div className="container mx-auto py-10">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Projects</CardTitle>
            <CardDescription>Manage your projects and their available hours.</CardDescription>
          </div>
          <Dialog
            open={isAddDialogOpen}
            onOpenChange={(open) => {
              setIsAddDialogOpen(open)
              if (!open) resetForm()
            }}
          >
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Project
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Project</DialogTitle>
                <DialogDescription>Add a new project to your list.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <FormSelect
                  label="Client"
                  value={formData.clientId}
                  onValueChange={(value) => handleFormChange("clientId", value)}
                  placeholder="Select a client"
                  error={errors.clientId}
                  required
                  disabled={isSubmitting}
                >
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.name}
                    </SelectItem>
                  ))}
                </FormSelect>

                <FormInput
                  label="Project Name"
                  value={formData.name}
                  onChange={(e) => handleFormChange("name", e.target.value)}
                  placeholder="Enter project name"
                  error={errors.name}
                  required
                  disabled={isSubmitting}
                />

                <FormInput
                  label="Hours Available"
                  type="number"
                  step="0.25"
                  min="0"
                  value={formData.unlimitedHours ? "" : formData.hoursAvailable || ""}
                  onChange={(e) => handleFormChange("hoursAvailable", Number.parseFloat(e.target.value) || 0)}
                  placeholder="Enter available hours"
                  error={errors.hoursAvailable}
                  disabled={formData.unlimitedHours || isSubmitting}
                />

                <div className="flex items-center space-x-2 mt-2">
                  <Checkbox
                    id="unlimitedHours"
                    checked={formData.unlimitedHours}
                    onCheckedChange={(checked) => {
                      const isUnlimited = checked === true
                      setFormData({
                        ...formData,
                        unlimitedHours: isUnlimited,
                        hoursAvailable: isUnlimited ? 0 : formData.hoursAvailable,
                      })
                      // Clear hours available error when switching to unlimited
                      if (isUnlimited && errors.hoursAvailable) {
                        setErrors((prev) => ({ ...prev, hoursAvailable: "" }))
                      }
                    }}
                    disabled={isSubmitting}
                  />
                  <label
                    htmlFor="unlimitedHours"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    Unlimited hours
                  </label>
                </div>

                <div className="flex items-center space-x-2 mt-2">
                  <Checkbox
                    id="active"
                    checked={formData.active}
                    onCheckedChange={(checked) => handleFormChange("active", checked === true)}
                    disabled={isSubmitting}
                  />
                  <label
                    htmlFor="active"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    Active project
                  </label>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleAddProject} disabled={isSubmitting}>
                  {isSubmitting ? "Adding..." : "Add Project"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {projects.length === 0 ? (
            <div className="flex h-40 items-center justify-center rounded-md border border-dashed">
              <p className="text-sm text-muted-foreground">No projects found. Add a project to get started.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project Name</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Hours Available</TableHead>
                  <TableHead>Active</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.map((project) => {
                  const client = getClientById(project.clientId)
                  return (
                    <TableRow key={project.id}>
                      <TableCell>{project.name}</TableCell>
                      <TableCell>{client?.name || "Unknown Client"}</TableCell>
                      <TableCell>{project.unlimitedHours ? "Unlimited" : project.hoursAvailable}</TableCell>
                      <TableCell>
                        <Checkbox
                          checked={project.active}
                          onCheckedChange={() => handleToggleActive(project)}
                          aria-label={`Toggle ${project.name} active status`}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => openEditDialog(project)}>
                          <Pencil className="h-4 w-4" />
                          <span className="sr-only">Edit</span>
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => openDeleteDialog(project)}>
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
            <DialogTitle>Edit Project</DialogTitle>
            <DialogDescription>Update project information.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-clientId">Client</Label>
              <Select
                value={formData.clientId}
                onValueChange={(value) => setFormData({ ...formData, clientId: value })}
              >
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
              <Label htmlFor="edit-name">Project Name</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter project name"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-hoursAvailable">Hours Available</Label>
              <Input
                id="edit-hoursAvailable"
                type="number"
                value={formData.hoursAvailable}
                onChange={(e) => setFormData({ ...formData, hoursAvailable: Number.parseFloat(e.target.value) || 0 })}
                placeholder="Enter available hours"
                disabled={formData.unlimitedHours}
              />
            </div>
            <div className="flex items-center space-x-2 mt-2">
              <Checkbox
                id="edit-unlimitedHours"
                checked={formData.unlimitedHours}
                onCheckedChange={(checked) =>
                  setFormData({
                    ...formData,
                    unlimitedHours: checked === true,
                    hoursAvailable: checked === true ? 0 : formData.hoursAvailable,
                  })
                }
              />
              <label
                htmlFor="edit-unlimitedHours"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                Unlimited hours
              </label>
            </div>
            <div className="flex items-center space-x-2 mt-2">
              <Checkbox
                id="edit-active"
                checked={formData.active}
                onCheckedChange={(checked) => setFormData({ ...formData, active: checked === true })}
              />
              <label
                htmlFor="edit-active"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                Active project
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleEditProject}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Project</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this project? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteProject}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

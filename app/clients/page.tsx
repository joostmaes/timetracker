"use client"

import { useState, useEffect } from "react"
import { Plus, Pencil, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { FormInput } from "@/components/ui/form-field"
import { useToast } from "@/hooks/use-toast"
import { useData, type Client } from "@/lib/data-context"
import { useAuth } from "@/lib/auth-context"
import { validateForm, hasErrors, commonRules, type ValidationErrors } from "@/lib/validation"

export default function ClientsPage() {
  const { clients, addClient, updateClient, deleteClient, projects, isLoading: dataLoading } = useData()
  const { user, isLoading: authLoading } = useAuth()
  const { toast } = useToast()
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [currentClient, setCurrentClient] = useState<Client | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    hourlyRate: 0,
    active: true,
  })
  const [errors, setErrors] = useState<ValidationErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isClient, setIsClient] = useState(false)

  // This ensures we only run client-side code after hydration
  useEffect(() => {
    setIsClient(true)
  }, [])

  // Validation rules for client form
  const validationRules = {
    name: {
      required: true,
      minLength: 2,
      maxLength: 100,
      custom: (value: string) => {
        if (value && value.trim().length < 2) {
          return "Client name must be at least 2 characters"
        }
        // Check for duplicate names (excluding current client when editing)
        const existingClient = clients.find(
          (c) => c.name.toLowerCase() === value.toLowerCase() && c.id !== currentClient?.id,
        )
        if (existingClient) {
          return "A client with this name already exists"
        }
        return null
      },
    },
    hourlyRate: {
      required: true,
      ...commonRules.hourlyRate,
    },
  }

  const validateFormData = () => {
    const newErrors = validateForm(formData, validationRules)
    setErrors(newErrors)
    return !hasErrors(newErrors)
  }

  const resetForm = () => {
    setFormData({ name: "", hourlyRate: 0, active: true })
    setErrors({})
    setIsSubmitting(false)
  }

  const handleAddClient = async () => {
    if (!validateFormData()) {
      return
    }

    setIsSubmitting(true)
    try {
      await addClient({
        name: formData.name.trim(),
        hourlyRate: formData.hourlyRate,
        active: formData.active,
      })

      resetForm()
      setIsAddDialogOpen(false)
      toast({
        title: "Success",
        description: "Client added successfully",
      })
    } catch (error) {
      console.error("Error adding client:", error)
      toast({
        title: "Error",
        description: "Failed to add client. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEditClient = async () => {
    if (!currentClient || !validateFormData()) {
      return
    }

    setIsSubmitting(true)
    try {
      await updateClient(currentClient.id, {
        name: formData.name.trim(),
        hourlyRate: formData.hourlyRate,
        active: formData.active,
      })

      resetForm()
      setCurrentClient(null)
      setIsEditDialogOpen(false)
      toast({
        title: "Success",
        description: "Client updated successfully",
      })
    } catch (error) {
      console.error("Error updating client:", error)
      toast({
        title: "Error",
        description: "Failed to update client. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteClient = async () => {
    if (!currentClient) return

    setIsSubmitting(true)
    try {
      // Check if client has projects
      const clientProjects = projects.filter((p) => p.clientId === currentClient.id)
      if (clientProjects.length > 0) {
        toast({
          title: "Warning",
          description: `This will also delete ${clientProjects.length} project(s) and all associated time logs.`,
          variant: "destructive",
        })
      }

      await deleteClient(currentClient.id)
      setCurrentClient(null)
      setIsDeleteDialogOpen(false)
      toast({
        title: "Success",
        description: "Client deleted successfully",
      })
    } catch (error) {
      console.error("Error deleting client:", error)
      toast({
        title: "Error",
        description: "Failed to delete client. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleToggleActive = async (client: Client) => {
    try {
      await updateClient(client.id, {
        name: client.name,
        hourlyRate: client.hourlyRate,
        active: !client.active,
      })
      toast({
        title: "Success",
        description: `Client ${!client.active ? "activated" : "deactivated"} successfully`,
      })
    } catch (error) {
      console.error("Error updating client status:", error)
      toast({
        title: "Error",
        description: "Failed to update client status. Please try again.",
        variant: "destructive",
      })
    }
  }

  const openEditDialog = (client: Client) => {
    setCurrentClient(client)
    setFormData({
      name: client.name,
      hourlyRate: client.hourlyRate,
      active: client.active,
    })
    setErrors({})
    setIsEditDialogOpen(true)
  }

  const openDeleteDialog = (client: Client) => {
    setCurrentClient(client)
    setIsDeleteDialogOpen(true)
  }

  const handleFormChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }))
    }
  }

  // Show loading state while authentication or data is loading
  if (!isClient || authLoading || dataLoading) {
    return (
      <div className="container mx-auto py-10">
        <Card>
          <CardHeader>
            <CardTitle>Clients</CardTitle>
            <CardDescription>Loading client data...</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex h-40 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-t-2 border-b-2 border-primary"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // If not authenticated in client-side, show a message
  if (isClient && !user) {
    return (
      <div className="container mx-auto py-10">
        <Card>
          <CardHeader>
            <CardTitle>Authentication Required</CardTitle>
            <CardDescription>Please log in to view clients.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-10">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Clients</CardTitle>
            <CardDescription>Manage your clients and their hourly rates.</CardDescription>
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
                Add Client
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Client</DialogTitle>
                <DialogDescription>Add a new client to your list.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <FormInput
                  label="Client Name"
                  value={formData.name}
                  onChange={(e) => handleFormChange("name", e.target.value)}
                  placeholder="Enter client name"
                  error={errors.name}
                  required
                  disabled={isSubmitting}
                />
                <FormInput
                  label="Hourly Rate ($)"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.hourlyRate || ""}
                  onChange={(e) => handleFormChange("hourlyRate", Number.parseFloat(e.target.value) || 0)}
                  placeholder="Enter hourly rate"
                  error={errors.hourlyRate}
                  required
                  disabled={isSubmitting}
                />
                <div className="flex items-center space-x-2">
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
                    Active client
                  </label>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)} disabled={isSubmitting}>
                  Cancel
                </Button>
                <Button onClick={handleAddClient} disabled={isSubmitting}>
                  {isSubmitting ? "Adding..." : "Add Client"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {clients.length === 0 ? (
            <div className="flex h-40 items-center justify-center rounded-md border border-dashed">
              <p className="text-sm text-muted-foreground">No clients found. Add a client to get started.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client Name</TableHead>
                  <TableHead>Hourly Rate</TableHead>
                  <TableHead>Active</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clients.map((client) => (
                  <TableRow key={client.id}>
                    <TableCell>{client.name}</TableCell>
                    <TableCell>${client.hourlyRate.toFixed(2)}</TableCell>
                    <TableCell>
                      <Checkbox
                        checked={client.active}
                        onCheckedChange={() => handleToggleActive(client)}
                        aria-label={`Toggle ${client.name} active status`}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => openEditDialog(client)}>
                        <Pencil className="h-4 w-4" />
                        <span className="sr-only">Edit</span>
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => openDeleteDialog(client)}>
                        <Trash2 className="h-4 w-4" />
                        <span className="sr-only">Delete</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open)
          if (!open) {
            resetForm()
            setCurrentClient(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Client</DialogTitle>
            <DialogDescription>Update client information.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <FormInput
              label="Client Name"
              value={formData.name}
              onChange={(e) => handleFormChange("name", e.target.value)}
              placeholder="Enter client name"
              error={errors.name}
              required
              disabled={isSubmitting}
            />
            <FormInput
              label="Hourly Rate ($)"
              type="number"
              step="0.01"
              min="0"
              value={formData.hourlyRate || ""}
              onChange={(e) => handleFormChange("hourlyRate", Number.parseFloat(e.target.value) || 0)}
              placeholder="Enter hourly rate"
              error={errors.hourlyRate}
              required
              disabled={isSubmitting}
            />
            <div className="flex items-center space-x-2">
              <Checkbox
                id="edit-active"
                checked={formData.active}
                onCheckedChange={(checked) => handleFormChange("active", checked === true)}
                disabled={isSubmitting}
              />
              <label
                htmlFor="edit-active"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                Active client
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button onClick={handleEditClient} disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Client</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this client? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteClient} disabled={isSubmitting}>
              {isSubmitting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

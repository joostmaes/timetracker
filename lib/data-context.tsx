"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "./auth-context"
import { getSupabaseClient } from "./supabase"

export interface Client {
  id: string
  name: string
  hourlyRate: number
  active: boolean
}

export interface Project {
  id: string
  clientId: string
  name: string
  hoursAvailable: number
  unlimitedHours: boolean
  active: boolean
}

export interface TimeLog {
  id: string
  clientId: string
  projectId: string
  date: string
  hours: number
  description: string
  billable: boolean
}

interface DataContextType {
  clients: Client[]
  projects: Project[]
  timeLogs: TimeLog[]
  isLoading: boolean
  addClient: (client: Omit<Client, "id">) => Promise<void>
  updateClient: (id: string, client: Omit<Client, "id">) => Promise<void>
  deleteClient: (id: string) => Promise<void>
  addProject: (project: Omit<Project, "id">) => Promise<void>
  updateProject: (id: string, project: Omit<Project, "id">) => Promise<void>
  deleteProject: (id: string) => Promise<void>
  addTimeLog: (timeLog: Omit<TimeLog, "id">) => Promise<void>
  updateTimeLog: (id: string, timeLog: Omit<TimeLog, "id">) => Promise<void>
  deleteTimeLog: (id: string) => Promise<void>
  getClientById: (id: string) => Client | undefined
  getProjectById: (id: string) => Project | undefined
  getProjectsByClientId: (clientId: string) => Project[]
  getRecentEntries: (limit?: number) => { clientId: string; projectId: string }[]
  migrateLocalDataToSupabase: () => Promise<void>
}

const DataContext = createContext<DataContextType | undefined>(undefined)

export function DataProvider({ children }: { children: ReactNode }) {
  const [clients, setClients] = useState<Client[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [timeLogs, setTimeLogs] = useState<TimeLog[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isClient, setIsClient] = useState(false)
  const { toast } = useToast()
  const { user } = useAuth()

  // Mark when we're on the client side
  useEffect(() => {
    setIsClient(true)
  }, [])

  // Load data from Supabase when user changes
  useEffect(() => {
    // Only run this effect on the client side
    if (!isClient) return

    if (!user) {
      setClients([])
      setProjects([])
      setTimeLogs([])
      setIsLoading(false)
      return
    }

    const fetchData = async () => {
      setIsLoading(true)
      try {
        const supabase = getSupabaseClient()

        // Fetch clients
        const { data: clientsData, error: clientsError } = await supabase.from("clients").select("*").order("name")

        if (clientsError) {
          console.error("Error fetching clients:", clientsError)
          // Continue with empty clients array
        } else {
          // Transform data to match our interfaces
          setClients(
            clientsData.map((client) => ({
              id: client.id,
              name: client.name,
              hourlyRate: client.hourly_rate,
              active: client.active !== false, // Default to true if not set
            })),
          )
        }

        // Fetch projects
        const { data: projectsData, error: projectsError } = await supabase.from("projects").select("*").order("name")

        if (projectsError) {
          console.error("Error fetching projects:", projectsError)
          // Continue with empty projects array
        } else {
          setProjects(
            projectsData.map((project) => ({
              id: project.id,
              clientId: project.client_id,
              name: project.name,
              hoursAvailable: project.hours_available,
              unlimitedHours: project.unlimited_hours,
              active: project.active !== false, // Default to true if not set
            })),
          )
        }

        // Fetch time logs
        const { data: timeLogsData, error: timeLogsError } = await supabase
          .from("time_logs")
          .select("*")
          .order("date", { ascending: false })

        if (timeLogsError) {
          console.error("Error fetching time logs:", timeLogsError)
          // Continue with empty time logs array
        } else {
          setTimeLogs(
            timeLogsData.map((log) => ({
              id: log.id,
              clientId: log.client_id,
              projectId: log.project_id,
              date: log.date,
              hours: log.hours,
              description: log.description || "",
              billable: log.billable,
            })),
          )
        }
      } catch (error) {
        console.error("Error fetching data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [user, toast, isClient])

  // Client CRUD operations
  const addClient = async (client: Omit<Client, "id">) => {
    if (!isClient) throw new Error("Cannot add client during server rendering")
    if (!user) throw new Error("User not authenticated")

    try {
      const supabase = getSupabaseClient()

      // Prepare the insert data, conditionally including active field
      const insertData: any = {
        name: client.name,
        hourly_rate: client.hourlyRate,
        user_id: user.id,
      }

      // Only include active field if it's supported
      try {
        insertData.active = client.active !== false // Default to true
      } catch (e) {
        // If active field is not supported, continue without it
        console.warn("Active field not supported for clients, skipping")
      }

      const { data, error } = await supabase.from("clients").insert(insertData).select().single()

      if (error) throw error

      const newClient = {
        id: data.id,
        name: data.name,
        hourlyRate: data.hourly_rate,
        active: data.active !== false,
      }

      setClients([...clients, newClient])
    } catch (error) {
      console.error("Error adding client:", error)
      throw error
    }
  }

  const updateClient = async (id: string, client: Omit<Client, "id">) => {
    if (!isClient) throw new Error("Cannot update client during server rendering")
    if (!user) throw new Error("User not authenticated")

    try {
      const supabase = getSupabaseClient()

      // Prepare the update data, conditionally including active field
      const updateData: any = {
        name: client.name,
        hourly_rate: client.hourlyRate,
      }

      // Only include active field if it's supported
      try {
        updateData.active = client.active
      } catch (e) {
        // If active field is not supported, continue without it
        console.warn("Active field not supported for clients, skipping")
      }

      const { error } = await supabase.from("clients").update(updateData).eq("id", id)

      if (error) throw error

      setClients(clients.map((c) => (c.id === id ? { ...client, id } : c)))
    } catch (error) {
      console.error("Error updating client:", error)
      throw error
    }
  }

  const deleteClient = async (id: string) => {
    if (!isClient) throw new Error("Cannot delete client during server rendering")
    if (!user) throw new Error("User not authenticated")

    try {
      const supabase = getSupabaseClient()
      const { error } = await supabase.from("clients").delete().eq("id", id)

      if (error) throw error

      // Due to cascade delete in the database, we don't need to delete related projects and time logs
      // from the database, but we do need to update our local state
      setClients(clients.filter((c) => c.id !== id))
      setProjects(projects.filter((p) => p.clientId !== id))
      setTimeLogs(timeLogs.filter((t) => t.clientId !== id))
    } catch (error) {
      console.error("Error deleting client:", error)
      throw error
    }
  }

  // Project CRUD operations
  const addProject = async (project: Omit<Project, "id">) => {
    if (!isClient) throw new Error("Cannot add project during server rendering")
    if (!user) throw new Error("User not authenticated")

    try {
      const supabase = getSupabaseClient()

      // Prepare the insert data, conditionally including active field
      const insertData: any = {
        client_id: project.clientId,
        name: project.name,
        hours_available: project.hoursAvailable,
        unlimited_hours: project.unlimitedHours,
        user_id: user.id,
      }

      // Try to include active field, but handle gracefully if column doesn't exist
      try {
        insertData.active = project.active !== false // Default to true
      } catch (e) {
        // If active field is not supported, continue without it
        console.warn("Active field not supported for projects, skipping")
      }

      const { data, error } = await supabase.from("projects").insert(insertData).select().single()

      if (error) {
        // If the error is about the active column, try again without it
        if (error.message?.includes("active") || error.message?.includes("column")) {
          console.warn("Retrying project insert without active field")
          delete insertData.active

          const { data: retryData, error: retryError } = await supabase
            .from("projects")
            .insert(insertData)
            .select()
            .single()

          if (retryError) throw retryError

          const newProject = {
            id: retryData.id,
            clientId: retryData.client_id,
            name: retryData.name,
            hoursAvailable: retryData.hours_available,
            unlimitedHours: retryData.unlimited_hours,
            active: true, // Default to true when column doesn't exist
          }

          setProjects([...projects, newProject])
          return
        }
        throw error
      }

      const newProject = {
        id: data.id,
        clientId: data.client_id,
        name: data.name,
        hoursAvailable: data.hours_available,
        unlimitedHours: data.unlimited_hours,
        active: data.active !== false,
      }

      setProjects([...projects, newProject])
    } catch (error) {
      console.error("Error adding project:", error)
      throw error
    }
  }

  const updateProject = async (id: string, project: Omit<Project, "id">) => {
    if (!isClient) throw new Error("Cannot update project during server rendering")
    if (!user) throw new Error("User not authenticated")

    try {
      const supabase = getSupabaseClient()

      // Prepare the update data, conditionally including active field
      const updateData: any = {
        client_id: project.clientId,
        name: project.name,
        hours_available: project.hoursAvailable,
        unlimited_hours: project.unlimitedHours,
      }

      // Try to include active field, but handle gracefully if column doesn't exist
      try {
        updateData.active = project.active
      } catch (e) {
        // If active field is not supported, continue without it
        console.warn("Active field not supported for projects, skipping")
      }

      const { error } = await supabase.from("projects").update(updateData).eq("id", id)

      if (error) {
        // If the error is about the active column, try again without it
        if (error.message?.includes("active") || error.message?.includes("column")) {
          console.warn("Retrying project update without active field")
          delete updateData.active

          const { error: retryError } = await supabase.from("projects").update(updateData).eq("id", id)

          if (retryError) throw retryError

          setProjects(projects.map((p) => (p.id === id ? { ...project, id } : p)))
          return
        }
        throw error
      }

      setProjects(projects.map((p) => (p.id === id ? { ...project, id } : p)))
    } catch (error) {
      console.error("Error updating project:", error)
      throw error
    }
  }

  const deleteProject = async (id: string) => {
    if (!isClient) throw new Error("Cannot delete project during server rendering")
    if (!user) throw new Error("User not authenticated")

    try {
      const supabase = getSupabaseClient()
      const { error } = await supabase.from("projects").delete().eq("id", id)

      if (error) throw error

      // Due to cascade delete in the database, we don't need to delete related time logs
      // from the database, but we do need to update our local state
      setProjects(projects.filter((p) => p.id !== id))
      setTimeLogs(timeLogs.filter((t) => t.projectId !== id))
    } catch (error) {
      console.error("Error deleting project:", error)
      throw error
    }
  }

  // TimeLog CRUD operations
  const addTimeLog = async (timeLog: Omit<TimeLog, "id">) => {
    if (!isClient) throw new Error("Cannot add time log during server rendering")
    if (!user) throw new Error("User not authenticated")

    try {
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from("time_logs")
        .insert({
          client_id: timeLog.clientId,
          project_id: timeLog.projectId,
          date: timeLog.date,
          hours: timeLog.hours,
          description: timeLog.description || null,
          billable: timeLog.billable !== undefined ? timeLog.billable : true,
          user_id: user.id,
        })
        .select()
        .single()

      if (error) throw error

      const newTimeLog = {
        id: data.id,
        clientId: data.client_id,
        projectId: data.project_id,
        date: data.date,
        hours: data.hours,
        description: data.description || "",
        billable: data.billable,
      }

      setTimeLogs([newTimeLog, ...timeLogs])
    } catch (error) {
      console.error("Error adding time log:", error)
      throw error
    }
  }

  const updateTimeLog = async (id: string, timeLog: Omit<TimeLog, "id">) => {
    if (!isClient) throw new Error("Cannot update time log during server rendering")
    if (!user) throw new Error("User not authenticated")

    try {
      const supabase = getSupabaseClient()
      const { error } = await supabase
        .from("time_logs")
        .update({
          client_id: timeLog.clientId,
          project_id: timeLog.projectId,
          date: timeLog.date,
          hours: timeLog.hours,
          description: timeLog.description || null,
          billable: timeLog.billable,
        })
        .eq("id", id)

      if (error) throw error

      setTimeLogs(timeLogs.map((t) => (t.id === id ? { ...timeLog, id } : t)))
    } catch (error) {
      console.error("Error updating time log:", error)
      throw error
    }
  }

  const deleteTimeLog = async (id: string) => {
    if (!isClient) throw new Error("Cannot delete time log during server rendering")
    if (!user) throw new Error("User not authenticated")

    try {
      const supabase = getSupabaseClient()
      const { error } = await supabase.from("time_logs").delete().eq("id", id)

      if (error) throw error

      setTimeLogs(timeLogs.filter((t) => t.id !== id))
    } catch (error) {
      console.error("Error deleting time log:", error)
      throw error
    }
  }

  // Helper functions
  const getClientById = (id: string) => {
    return clients.find((c) => c.id === id)
  }

  const getProjectById = (id: string) => {
    return projects.find((p) => p.id === id)
  }

  const getProjectsByClientId = (clientId: string) => {
    return projects.filter((p) => p.clientId === clientId && p.active !== false)
  }

  // Get recent entries
  const getRecentEntries = (limit = 5) => {
    // Get unique client/project combinations from recent time logs
    const recentLogs = [...timeLogs]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 20)

    const uniqueClientProjects = new Map()

    recentLogs.forEach((log) => {
      const key = `${log.clientId}-${log.projectId}`
      if (!uniqueClientProjects.has(key)) {
        uniqueClientProjects.set(key, {
          clientId: log.clientId,
          projectId: log.projectId,
        })
      }
    })

    return Array.from(uniqueClientProjects.values()).slice(0, limit)
  }

  // Migration function to move data from localStorage to Supabase
  const migrateLocalDataToSupabase = async () => {
    if (!isClient) throw new Error("Cannot migrate data during server rendering")
    if (!user) throw new Error("User not authenticated")

    try {
      setIsLoading(true)
      const supabase = getSupabaseClient()

      // Get data from localStorage
      const storedClients = localStorage.getItem("clients")
      const storedProjects = localStorage.getItem("projects")
      const storedTimeLogs = localStorage.getItem("timeLogs")

      if (!storedClients && !storedProjects && !storedTimeLogs) {
        return
      }

      // Parse localStorage data
      const localClients = storedClients ? JSON.parse(storedClients) : []
      const localProjects = storedProjects ? JSON.parse(storedProjects) : []
      const localTimeLogs = storedTimeLogs ? JSON.parse(storedTimeLogs) : []

      // Create a mapping of old IDs to new IDs
      const clientIdMap = new Map()
      const projectIdMap = new Map()

      // Insert clients
      for (const client of localClients) {
        try {
          const insertData: any = {
            name: client.name,
            hourly_rate: client.hourlyRate,
            user_id: user.id,
          }

          // Try to include active field
          try {
            insertData.active = client.active !== false // Default to true for migrated clients
          } catch (e) {
            console.warn("Active field not supported for clients during migration, skipping")
          }

          const { data, error } = await supabase.from("clients").insert(insertData).select().single()

          if (error) {
            console.error("Error migrating client:", error)
            continue
          }

          clientIdMap.set(client.id, data.id)
        } catch (error) {
          console.error("Error in client migration:", error)
          continue
        }
      }

      // Insert projects
      for (const project of localProjects) {
        const newClientId = clientIdMap.get(project.clientId)
        if (!newClientId) continue // Skip if client wasn't migrated

        try {
          const insertData: any = {
            client_id: newClientId,
            name: project.name,
            hours_available: project.hoursAvailable,
            unlimited_hours: project.unlimitedHours || false,
            user_id: user.id,
          }

          // Try to include active field
          try {
            insertData.active = project.active !== false // Default to true for migrated projects
          } catch (e) {
            console.warn("Active field not supported for projects during migration, skipping")
          }

          const { data, error } = await supabase.from("projects").insert(insertData).select().single()

          if (error) {
            console.error("Error migrating project:", error)
            continue
          }

          projectIdMap.set(project.id, data.id)
        } catch (error) {
          console.error("Error in project migration:", error)
          continue
        }
      }

      // Insert time logs
      for (const log of localTimeLogs) {
        const newClientId = clientIdMap.get(log.clientId)
        const newProjectId = projectIdMap.get(log.projectId)
        if (!newClientId || !newProjectId) continue // Skip if client or project wasn't migrated

        try {
          const { error } = await supabase.from("time_logs").insert({
            client_id: newClientId,
            project_id: newProjectId,
            date: log.date,
            hours: log.hours,
            description: log.description || null,
            billable: log.billable !== undefined ? log.billable : true,
            user_id: user.id,
          })

          if (error) {
            console.error("Error migrating time log:", error)
            continue
          }
        } catch (error) {
          console.error("Error in time log migration:", error)
          continue
        }
      }

      // Reload data from Supabase
      try {
        const { data: clientsData } = await supabase.from("clients").select("*").order("name")
        const { data: projectsData } = await supabase.from("projects").select("*").order("name")
        const { data: timeLogsData } = await supabase.from("time_logs").select("*").order("date", { ascending: false })

        // Transform data to match our interfaces
        setClients(
          clientsData.map((client) => ({
            id: client.id,
            name: client.name,
            hourlyRate: client.hourly_rate,
            active: client.active !== false,
          })),
        )

        setProjects(
          projectsData.map((project) => ({
            id: project.id,
            clientId: project.client_id,
            name: project.name,
            hoursAvailable: project.hours_available,
            unlimitedHours: project.unlimited_hours,
            active: project.active !== false,
          })),
        )

        setTimeLogs(
          timeLogsData.map((log) => ({
            id: log.id,
            clientId: log.client_id,
            projectId: log.project_id,
            date: log.date,
            hours: log.hours,
            description: log.description || "",
            billable: log.billable,
          })),
        )
      } catch (error) {
        console.error("Error reloading data after migration:", error)
      }
    } catch (error) {
      console.error("Error during migration:", error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <DataContext.Provider
      value={{
        clients,
        projects,
        timeLogs,
        isLoading,
        addClient,
        updateClient,
        deleteClient,
        addProject,
        updateProject,
        deleteProject,
        addTimeLog,
        updateTimeLog,
        deleteTimeLog,
        getClientById,
        getProjectById,
        getProjectsByClientId,
        getRecentEntries,
        migrateLocalDataToSupabase,
      }}
    >
      {children}
    </DataContext.Provider>
  )
}

export function useData() {
  const context = useContext(DataContext)
  if (context === undefined) {
    throw new Error("useData must be used within a DataProvider")
  }
  return context
}

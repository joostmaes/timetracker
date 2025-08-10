export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      clients: {
        Row: {
          id: string
          name: string
          hourly_rate: number
          active: boolean
          created_at: string
          updated_at: string
          user_id: string
        }
        Insert: {
          id?: string
          name: string
          hourly_rate: number
          active?: boolean
          created_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          id?: string
          name?: string
          hourly_rate?: number
          active?: boolean
          created_at?: string
          updated_at?: string
          user_id?: string
        }
      }
      projects: {
        Row: {
          id: string
          client_id: string
          name: string
          hours_available: number
          unlimited_hours: boolean
          active: boolean
          created_at: string
          updated_at: string
          user_id: string
        }
        Insert: {
          id?: string
          client_id: string
          name: string
          hours_available?: number
          unlimited_hours?: boolean
          active?: boolean
          created_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          id?: string
          client_id?: string
          name?: string
          hours_available?: number
          unlimited_hours?: boolean
          active?: boolean
          created_at?: string
          updated_at?: string
          user_id?: string
        }
      }
      time_logs: {
        Row: {
          id: string
          client_id: string
          project_id: string
          date: string
          hours: number
          description: string | null
          billable: boolean
          created_at: string
          updated_at: string
          user_id: string
        }
        Insert: {
          id?: string
          client_id: string
          project_id: string
          date: string
          hours: number
          description?: string | null
          billable?: boolean
          created_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          id?: string
          client_id?: string
          project_id?: string
          date?: string
          hours?: number
          description?: string | null
          billable?: boolean
          created_at?: string
          updated_at?: string
          user_id?: string
        }
      }
    }
  }
}

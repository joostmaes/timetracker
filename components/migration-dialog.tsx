"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useData } from "@/lib/data-context"
import { useToast } from "@/hooks/use-toast"
import { CloudUpload, Loader2 } from "lucide-react"

export function MigrationDialog() {
  const [open, setOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const { migrateLocalDataToSupabase } = useData()
  const { toast } = useToast()

  const handleMigration = async () => {
    setIsLoading(true)
    try {
      await migrateLocalDataToSupabase()
      setOpen(false)
    } catch (error) {
      toast({
        title: "Migration Failed",
        description: "There was an error migrating your data",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <CloudUpload className="mr-2 h-4 w-4" />
          Migrate Local Data
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Migrate Your Data</DialogTitle>
          <DialogDescription>
            This will migrate all your locally stored data to your Supabase account. Your data will be securely stored
            in the cloud and accessible from any device.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <p className="text-sm text-muted-foreground">This process will:</p>
          <ul className="list-disc pl-5 text-sm text-muted-foreground mt-2">
            <li>Copy all your clients, projects, and time logs to the cloud</li>
            <li>Keep your local data intact (it won't be deleted)</li>
            <li>Link all data to your current account</li>
          </ul>
          <p className="mt-4 text-sm font-medium">Are you sure you want to proceed?</p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={handleMigration} disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Migrating...
              </>
            ) : (
              "Start Migration"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

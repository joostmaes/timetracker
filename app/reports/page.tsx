"use client"

import { useState, useEffect } from "react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useData } from "@/lib/data-context"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { CalendarIcon } from "lucide-react"
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  startOfDay,
  endOfDay,
  startOfYear,
  endOfYear,
  addMonths,
  addWeeks,
  subMonths,
  subWeeks,
  getWeek,
  parseISO,
} from "date-fns"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"

type TimeRange = "custom" | "daily" | "weekly" | "monthly" | "yearly"
type GroupBy = "client" | "project"

export default function ReportsPage() {
  const { clients, projects, timeLogs, getClientById, getProjectById } = useData()
  const [timeRange, setTimeRange] = useState<TimeRange>("monthly")
  const [groupBy, setGroupBy] = useState<GroupBy>("client")
  const [selectedClientId, setSelectedClientId] = useState<string>("all")
  const [billableFilter, setBillableFilter] = useState<"all" | "billable" | "non-billable">("all")

  // Add state for date range
  const [startDate, setStartDate] = useState<string>(format(startOfMonth(new Date()), "yyyy-MM-dd"))
  const [endDate, setEndDate] = useState<string>(format(endOfMonth(new Date()), "yyyy-MM-dd"))

  // Add state for period selection
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [selectedMonth, setSelectedMonth] = useState<string>(format(new Date(), "yyyy-MM"))
  const [selectedWeek, setSelectedWeek] = useState<string>(format(new Date(), "yyyy-MM-dd"))
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear())

  // Generate month options for the last 24 months
  const generateMonthOptions = () => {
    const options = []
    const today = new Date()

    for (let i = 0; i < 24; i++) {
      const date = subMonths(today, i)
      const value = format(date, "yyyy-MM")
      const label = format(date, "MMMM yyyy")
      options.push({ value, label })
    }

    return options
  }

  // Generate year options for the last 5 years
  const generateYearOptions = () => {
    const options = []
    const currentYear = new Date().getFullYear()

    for (let i = 0; i < 5; i++) {
      const year = currentYear - i
      options.push({ value: year, label: year.toString() })
    }

    return options
  }

  // Generate week options for the last 12 weeks
  const generateWeekOptions = () => {
    const options = []
    const today = new Date()

    for (let i = 0; i < 12; i++) {
      const date = subWeeks(today, i)
      const weekStart = startOfWeek(date, { weekStartsOn: 1 })
      const weekEnd = endOfWeek(date, { weekStartsOn: 1 })
      const value = format(weekStart, "yyyy-MM-dd")
      const label = `Week ${getWeek(date, { weekStartsOn: 1 })}: ${format(weekStart, "MMM d")} - ${format(weekEnd, "MMM d")}`
      options.push({ value, label })
    }

    return options
  }

  // Generate day options for the last 30 days
  const generateDayOptions = () => {
    const options = []
    const today = new Date()

    for (let i = 0; i < 30; i++) {
      const date = new Date(today)
      date.setDate(today.getDate() - i)
      const value = format(date, "yyyy-MM-dd")
      const label = format(date, "EEEE, MMMM d, yyyy")
      options.push({ value, label })
    }

    return options
  }

  // Update date range when time range or selected period changes
  useEffect(() => {
    let start: Date
    let end: Date

    if (timeRange === "daily") {
      const selectedDay = selectedDate
      start = startOfDay(selectedDay)
      end = endOfDay(selectedDay)
    } else if (timeRange === "weekly") {
      const weekStart = parseISO(selectedWeek)
      start = startOfWeek(weekStart, { weekStartsOn: 1 })
      end = endOfWeek(weekStart, { weekStartsOn: 1 })
    } else if (timeRange === "monthly") {
      const [year, month] = selectedMonth.split("-").map(Number)
      start = startOfMonth(new Date(year, month - 1))
      end = endOfMonth(new Date(year, month - 1))
    } else if (timeRange === "yearly") {
      start = startOfYear(new Date(selectedYear, 0, 1))
      end = endOfYear(new Date(selectedYear, 0, 1))
    } else {
      // Don't update dates for custom range
      return
    }

    setStartDate(format(start, "yyyy-MM-dd"))
    setEndDate(format(end, "yyyy-MM-dd"))
  }, [timeRange, selectedDate, selectedMonth, selectedWeek, selectedYear])

  // Filter time logs based on selected date range and client
  const filterTimeLogs = () => {
    const start = new Date(startDate)
    const end = new Date(endDate)
    end.setHours(23, 59, 59, 999) // Set to end of day

    return timeLogs.filter((log) => {
      const logDate = new Date(log.date)
      const isInDateRange = logDate >= start && logDate <= end
      const isSelectedClient = selectedClientId === "all" || log.clientId === selectedClientId
      const matchesBillableFilter =
        billableFilter === "all" ||
        (billableFilter === "billable" && log.billable !== false) ||
        (billableFilter === "non-billable" && log.billable === false)

      return isInDateRange && isSelectedClient && matchesBillableFilter
    })
  }

  // Group time logs by client or project
  const groupTimeLogs = (logs: typeof timeLogs) => {
    const grouped = new Map<string, { id: string; name: string; hours: number; earnings: number }>()

    logs.forEach((log) => {
      const groupId = groupBy === "client" ? log.clientId : log.projectId
      const client = getClientById(log.clientId)
      const hourlyRate = client?.hourlyRate || 0
      const earnings = log.billable !== false ? log.hours * hourlyRate : 0

      if (grouped.has(groupId)) {
        const existing = grouped.get(groupId)!
        existing.hours += log.hours
        existing.earnings += earnings
      } else {
        const name =
          groupBy === "client"
            ? getClientById(groupId)?.name || "Unknown Client"
            : getProjectById(groupId)?.name || "Unknown Project"

        grouped.set(groupId, {
          id: groupId,
          name,
          hours: log.hours,
          earnings,
        })
      }
    })

    return Array.from(grouped.values())
  }

  // Calculate project hours remaining - only show active projects
  const calculateProjectHours = () => {
    const activeProjects = projects.filter((project) => project.active !== false)

    const projectHours = activeProjects.map((project) => {
      // Get all time logs for this project
      const projectLogs = timeLogs.filter((log) => log.projectId === project.id)
      const totalHoursLogged = projectLogs.reduce((sum, log) => sum + log.hours, 0)

      // Calculate hours remaining
      const hoursRemaining = project.unlimitedHours
        ? Number.POSITIVE_INFINITY
        : Math.max(0, project.hoursAvailable - totalHoursLogged)

      // Calculate percentage used
      const percentageUsed = project.unlimitedHours
        ? 0
        : Math.min(100, (totalHoursLogged / project.hoursAvailable) * 100)

      return {
        id: project.id,
        name: project.name,
        client: getClientById(project.clientId)?.name || "Unknown Client",
        hoursAvailable: project.unlimitedHours ? "Unlimited" : project.hoursAvailable,
        hoursLogged: totalHoursLogged,
        hoursRemaining,
        percentageUsed,
        unlimited: project.unlimitedHours,
      }
    })

    // Sort by percentage used (highest first)
    return projectHours.sort((a, b) => {
      if (a.unlimited && !b.unlimited) return 1
      if (!a.unlimited && b.unlimited) return -1
      return (b.percentageUsed as number) - (a.percentageUsed as number)
    })
  }

  const filteredLogs = filterTimeLogs()
  const groupedData = groupTimeLogs(filteredLogs)
  const projectHoursData = calculateProjectHours()

  // Calculate totals
  const totalHours = groupedData.reduce((sum, item) => sum + item.hours, 0)
  const totalEarnings = groupedData.reduce((sum, item) => sum + item.earnings, 0)

  // Prepare data for chart
  const chartData = groupedData.map((item) => ({
    name: item.name,
    hours: item.hours,
    earnings: item.earnings,
  }))

  // Random colors for chart bars
  const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884D8", "#82ca9d"]

  // Helper function to format date for display
  const formatDateRange = () => {
    if (timeRange === "daily") {
      return format(new Date(startDate), "MMMM d, yyyy")
    } else {
      return `${format(new Date(startDate), "MMM d, yyyy")} - ${format(new Date(endDate), "MMM d, yyyy")}`
    }
  }

  // Handle period navigation
  const navigatePeriod = (direction: "prev" | "next") => {
    if (timeRange === "daily") {
      const currentDate = new Date(selectedDate)
      const newDate =
        direction === "prev"
          ? new Date(currentDate.setDate(currentDate.getDate() - 1))
          : new Date(currentDate.setDate(currentDate.getDate() + 1))
      setSelectedDate(newDate)
    } else if (timeRange === "weekly") {
      const weekStart = parseISO(selectedWeek)
      const newWeekStart = direction === "prev" ? subWeeks(weekStart, 1) : addWeeks(weekStart, 1)
      setSelectedWeek(format(newWeekStart, "yyyy-MM-dd"))
    } else if (timeRange === "monthly") {
      const [year, month] = selectedMonth.split("-").map(Number)
      const currentDate = new Date(year, month - 1)
      const newDate = direction === "prev" ? subMonths(currentDate, 1) : addMonths(currentDate, 1)
      setSelectedMonth(format(newDate, "yyyy-MM"))
    } else if (timeRange === "yearly") {
      const newYear = direction === "prev" ? selectedYear - 1 : selectedYear + 1
      setSelectedYear(newYear)
    }
  }

  return (
    <div className="container mx-auto py-10">
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Reports</CardTitle>
          <CardDescription>View time and earnings reports for your projects.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6">
            <div className="flex flex-col gap-4 sm:flex-row flex-wrap">
              <div className="grid gap-2">
                <label className="text-sm font-medium">Time Range</label>
                <Select value={timeRange} onValueChange={(value: TimeRange) => setTimeRange(value)}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Select time range" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                    <SelectItem value="custom">Custom Range</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <label className="text-sm font-medium">Group By</label>
                <Select value={groupBy} onValueChange={(value: GroupBy) => setGroupBy(value)}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Select grouping" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="client">Client</SelectItem>
                    <SelectItem value="project">Project</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <label className="text-sm font-medium">Client</label>
                <Select value={selectedClientId} onValueChange={setSelectedClientId}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Select client" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Clients</SelectItem>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <label className="text-sm font-medium">Billable Status</label>
                <Select
                  value={billableFilter}
                  onValueChange={(value: "all" | "billable" | "non-billable") => setBillableFilter(value)}
                >
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filter by billable" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Entries</SelectItem>
                    <SelectItem value="billable">Billable Only</SelectItem>
                    <SelectItem value="non-billable">Non-billable Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Period selector based on time range */}
            <div className="grid gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium">Select Period</h3>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => navigatePeriod("prev")}>
                    Previous
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => navigatePeriod("next")}>
                    Next
                  </Button>
                </div>
              </div>

              {/* Daily selector */}
              {timeRange === "daily" && (
                <Select
                  value={format(selectedDate, "yyyy-MM-dd")}
                  onValueChange={(value) => setSelectedDate(new Date(value))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a day" />
                  </SelectTrigger>
                  <SelectContent>
                    {generateDayOptions().map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              {/* Weekly selector */}
              {timeRange === "weekly" && (
                <Select value={selectedWeek} onValueChange={setSelectedWeek}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a week" />
                  </SelectTrigger>
                  <SelectContent>
                    {generateWeekOptions().map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              {/* Monthly selector */}
              {timeRange === "monthly" && (
                <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a month" />
                  </SelectTrigger>
                  <SelectContent>
                    {generateMonthOptions().map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              {/* Yearly selector */}
              {timeRange === "yearly" && (
                <Select
                  value={selectedYear.toString()}
                  onValueChange={(value) => setSelectedYear(Number.parseInt(value))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a year" />
                  </SelectTrigger>
                  <SelectContent>
                    {generateYearOptions().map((option) => (
                      <SelectItem key={option.value.toString()} value={option.value.toString()}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              {/* Custom date range */}
              {timeRange === "custom" && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <label className="text-sm font-medium">Start Date</label>
                    <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                  </div>
                  <div className="grid gap-2">
                    <label className="text-sm font-medium">End Date</label>
                    <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-center">
                <Badge variant="outline" className="text-sm">
                  <CalendarIcon className="h-3 w-3 mr-1" />
                  {formatDateRange()}
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Summary</CardTitle>
            <CardDescription>{formatDateRange()}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border p-4">
                <div className="text-sm font-medium text-muted-foreground">Total Hours</div>
                <div className="text-2xl font-bold">{totalHours.toFixed(2)}</div>
              </div>
              <div className="rounded-lg border p-4">
                <div className="text-sm font-medium text-muted-foreground">Total Earnings</div>
                <div className="text-2xl font-bold">${totalEarnings.toFixed(2)}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Visualization</CardTitle>
            <CardDescription>{groupBy === "client" ? "Hours by Client" : "Hours by Project"}</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="hours">
              <TabsList className="mb-4">
                <TabsTrigger value="hours">Hours</TabsTrigger>
                <TabsTrigger value="earnings">Earnings</TabsTrigger>
              </TabsList>
              <TabsContent value="hours" className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis />
                    <Tooltip formatter={(value) => [`${value} hours`, "Hours"]} />
                    <Bar dataKey="hours">
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </TabsContent>
              <TabsContent value="earnings" className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis />
                    <Tooltip formatter={(value) => [`$${value}`, "Earnings"]} />
                    <Bar dataKey="earnings">
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      {/* Project Hours Remaining Card */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Project Hours Remaining</CardTitle>
          <CardDescription>Track available hours and usage across active projects</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {projectHoursData.map((project) => (
              <div key={project.id} className="space-y-2">
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="font-medium">{project.name}</h4>
                    <p className="text-sm text-muted-foreground">{project.client}</p>
                  </div>
                  <div className="text-right">
                    <div className="font-medium">
                      {project.hoursLogged.toFixed(2)} / {project.unlimited ? "∞" : project.hoursAvailable} hours
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {project.unlimited ? "Unlimited" : `${project.hoursRemaining.toFixed(2)} hours remaining`}
                    </p>
                  </div>
                </div>
                {!project.unlimited && (
                  <Progress
                    value={project.percentageUsed as number}
                    className={`h-2 ${(project.percentageUsed as number) > 90 ? "bg-red-100" : "bg-gray-100"}`}
                  />
                )}
              </div>
            ))}

            {projectHoursData.length === 0 && (
              <div className="text-center py-6 text-muted-foreground">No active projects found</div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Detailed Report</CardTitle>
          <CardDescription>
            Breakdown of {groupBy === "client" ? "clients" : "projects"} with hours and earnings
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{groupBy === "client" ? "Client" : "Project"}</TableHead>
                <TableHead>Hours</TableHead>
                <TableHead>Earnings</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {groupedData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center">
                    No data available for the selected filters
                  </TableCell>
                </TableRow>
              ) : (
                groupedData.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{item.name}</TableCell>
                    <TableCell>{item.hours.toFixed(2)}</TableCell>
                    <TableCell>${item.earnings.toFixed(2)}</TableCell>
                  </TableRow>
                ))
              )}
              <TableRow className="font-medium">
                <TableCell>Total</TableCell>
                <TableCell>{totalHours.toFixed(2)}</TableCell>
                <TableCell>${totalEarnings.toFixed(2)}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

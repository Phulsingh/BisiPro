import { useCallback, useEffect, useState } from "react"
import { Link } from "react-router-dom"
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Layers,
  RefreshCw,
  UserCheck,
  Users,
} from "lucide-react"

import {
  AgentDashboardService,
  type AgentDashboardActivity,
  type AgentDashboardData,
  type AssignedGroup,
} from "@/services/agentDashboardService"
import { BisiType } from "@/enums/enum"
import { cn, formatCurrency, getInitials, greetingForNow } from "@/lib/utils"
import { useAuth } from "@/context/authContext"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

const bisiTypeLabels: Record<BisiType, string> = {
  [BisiType.FixedRotation]: "Fixed Rotation",
  [BisiType.Auction]: "Auction",
  [BisiType.LuckyDraw]: "Lucky Draw",
  [BisiType.ManualSelection]: "Manual Selection",
}

const percentOf = (part: number, total: number) =>
  total > 0 ? Math.round((part / total) * 100) : 0

const formatActivityTime = (value: string) => {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return "Recently"

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  })
}

const MetricCard = ({
  icon: Icon,
  label,
  value,
  caption,
  progress,
}: {
  icon: React.ElementType
  label: string
  value: number
  caption: string
  progress: number
}) => (
  <div className="rounded-xl border border-brand bg-surface p-5 shadow-sm transition-colors hover:border-teal/40">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-medium text-ink-subtle">{label}</p>
        <p className="mt-1.5 text-3xl font-bold tracking-tight text-brand-ink">{value}</p>
      </div>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-leaf/40 bg-tint/70 text-teal-strong">
        <Icon className="size-5" />
      </span>
    </div>
    <div className="mt-4">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-500"
          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        />
      </div>
      <p className="mt-2 text-xs text-ink-muted">{caption}</p>
    </div>
  </div>
)

const EmptyState = ({ icon: Icon, title, message }: { icon: React.ElementType; title: string; message: string }) => (
  <div className="flex min-h-52 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-canvas/40 p-8 text-center">
    <span className="mb-3 flex size-10 items-center justify-center rounded-full border border-border bg-surface text-teal">
      <Icon className="size-5" />
    </span>
    <p className="text-sm font-semibold text-brand-ink">{title}</p>
    <p className="mt-1 max-w-xs text-xs text-ink-muted">{message}</p>
  </div>
)

const GroupCard = ({ group }: { group: AssignedGroup }) => {
  const occupancy = Math.min(100, Math.max(0, group.occupancyPercentage))
  const bisiType = bisiTypeLabels[group.bisiType] ?? "Savings group"

  return (
    <Link
      to={`/groups/${encodeURIComponent(group.groupId)}`}
      className="block rounded-xl border border-border-soft p-4 transition-colors hover:border-teal/45 hover:bg-canvas/50"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-leaf/40 bg-tint/70 text-xs font-bold text-teal-strong">
          {getInitials(group.groupName)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate font-semibold text-ink" title={group.groupName}>
                {group.groupName}
              </p>
              <p className="mt-0.5 text-xs text-ink-subtle">{bisiType}</p>
            </div>
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold",
                group.isActive
                  ? "border-leaf/40 bg-tint/70 text-teal-strong"
                  : "border-gray-200 bg-gray-100 text-gray-500",
              )}
            >
              <span className={cn("size-1.5 rounded-full", group.isActive ? "bg-primary" : "bg-gray-400")} />
              {group.isActive ? "Active" : "Inactive"}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <span className="text-ink-muted">
              Monthly <strong className="font-semibold text-ink">{formatCurrency(group.monthlyAmount)}</strong>
            </span>
            <span className="text-right text-ink-muted">
              Collection day <strong className="font-semibold text-ink">{group.collectionDay}</strong>
            </span>
          </div>
          <div className="mt-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-ink-soft">{group.joinedMembers} of {group.totalMembers} members</span>
              <span className="text-ink-subtle">{group.availableSlots} slots open</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${occupancy}%` }} />
            </div>
          </div>
        </div>
        <ChevronRight className="mt-1 size-4 shrink-0 text-[#a0b0aa] dark:text-ink-faint" />
      </div>
    </Link>
  )
}

const ActivityItem = ({ activity }: { activity: AgentDashboardActivity }) => (
  <div className="flex gap-3 rounded-xl p-2.5">
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-leaf/40 bg-tint/70 text-teal-strong">
      <Activity className="size-4" />
    </span>
    <div className="min-w-0 flex-1">
      <p className="text-sm leading-5 text-ink-soft">{activity.message}</p>
      <p className="mt-1 flex items-center gap-1 text-xs text-ink-subtle">
        <Clock3 className="size-3" />
        {formatActivityTime(activity.createdAt)}
      </p>
    </div>
  </div>
)

const AgentDashboardPage = () => {
  const { user } = useAuth()
  const [dashboard, setDashboard] = useState<AgentDashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await AgentDashboardService.getAgentDashboard()

      if (response?.isSuccess && response.data) {
        setDashboard(response.data)
      } else {
        setError(response?.error || "Failed to fetch your dashboard data.")
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred while fetching the dashboard."
      console.error("Error fetching agent dashboard:", err)
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchDashboard()
  }, [fetchDashboard])

  const firstName = user?.fullName?.trim().split(/\s+/)[0] || "there"
  const activeGroupShare = percentOf(dashboard?.activeGroups ?? 0, dashboard?.totalAssignedGroups ?? 0)
  const activeMemberShare = percentOf(dashboard?.activeMembers ?? 0, dashboard?.totalMembers ?? 0)
  const requestsHandled = (dashboard?.approvedJoinRequests ?? 0) + (dashboard?.rejectedJoinRequests ?? 0)
  const requestTotal = requestsHandled + (dashboard?.pendingJoinRequests ?? 0)
  const requestProgress = percentOf(requestsHandled, requestTotal)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-page-title font-bold tracking-tight text-brand-ink">
            {greetingForNow()}, {firstName}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">Track your assigned savings groups, members, and join requests.</p>
        </div>
        <Button
          onClick={fetchDashboard}
          disabled={loading}
          variant="outline"
          className="h-10 cursor-pointer gap-2 rounded-xl border-border bg-surface px-4 text-ink-soft hover:bg-canvas sm:self-center"
        >
          <RefreshCw className={cn("size-4", loading && "animate-spin")} />
          <span>Refresh</span>
        </Button>
      </div>

      {error ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/50 p-8 text-center text-red-800">
          <AlertTriangle className="mb-3 size-10 text-red-600" />
          <h2 className="text-lg font-bold">Failed to Load Dashboard</h2>
          <p className="mt-1 max-w-md text-sm text-red-700/80">{error}</p>
          <Button
            onClick={fetchDashboard}
            variant="outline"
            className="mt-4 cursor-pointer rounded-xl border-red-200 bg-surface text-red-800 hover:bg-red-50"
          >
            Try Again
          </Button>
        </div>
      ) : loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="rounded-xl border border-brand bg-surface p-5 shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="space-y-2"><Skeleton className="h-3 w-24" /><Skeleton className="h-8 w-16" /></div>
                  <Skeleton className="size-10 rounded-xl" />
                </div>
                <Skeleton className="mt-4 h-1.5 w-full rounded-full" />
                <Skeleton className="mt-2 h-3 w-32" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(20rem,1fr)]">
            <Skeleton className="h-96 rounded-xl" />
            <Skeleton className="h-96 rounded-xl" />
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              icon={Layers}
              label="Assigned Groups"
              value={dashboard?.totalAssignedGroups ?? 0}
              progress={activeGroupShare}
              caption={`${dashboard?.activeGroups ?? 0} active · ${dashboard?.inactiveGroups ?? 0} inactive`}
            />
            <MetricCard
              icon={CheckCircle2}
              label="Active Groups"
              value={dashboard?.activeGroups ?? 0}
              progress={activeGroupShare}
              caption={`${activeGroupShare}% of assigned groups`}
            />
            <MetricCard
              icon={Users}
              label="Total Members"
              value={dashboard?.totalMembers ?? 0}
              progress={activeMemberShare}
              caption={`${dashboard?.activeMembers ?? 0} active · ${dashboard?.inactiveMembers ?? 0} inactive`}
            />
            <MetricCard
              icon={UserCheck}
              label="Pending Requests"
              value={dashboard?.pendingJoinRequests ?? 0}
              progress={requestProgress}
              caption={`${dashboard?.approvedJoinRequests ?? 0} approved · ${dashboard?.rejectedJoinRequests ?? 0} rejected`}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(20rem,1fr)]">
            <section className="rounded-xl border border-brand bg-surface shadow-sm">
              <div className="flex items-start justify-between gap-4 p-5">
                <div>
                  <h2 className="text-base font-bold text-brand-ink">Assigned Groups</h2>
                  <p className="mt-0.5 text-xs text-ink-muted">Capacity and collection details for the groups you manage.</p>
                </div>
                <Link to="/groups" className="shrink-0 text-sm font-semibold text-teal hover:text-teal-strong">View all</Link>
              </div>
              <div className="h-px bg-border-soft" />
              <div className="space-y-3 p-4">
                {dashboard?.assignedGroups?.length ? (
                  dashboard.assignedGroups.map((group) => <GroupCard key={group.groupId} group={group} />)
                ) : (
                  <EmptyState icon={Layers} title="No assigned groups" message="Groups assigned to you will appear here." />
                )}
              </div>
            </section>

            <section className="flex flex-col rounded-xl border border-brand bg-surface shadow-sm">
              <div className="p-5">
                <h2 className="text-base font-bold text-brand-ink">Recent Activity</h2>
                <p className="mt-0.5 text-xs text-ink-muted">Latest updates from your assigned groups.</p>
              </div>
              <div className="h-px bg-border-soft" />
              <div className="flex-1 space-y-1 p-3">
                {dashboard?.recentActivities?.length ? (
                  dashboard.recentActivities.map((activity) => <ActivityItem key={activity.id} activity={activity} />)
                ) : (
                  <EmptyState icon={CalendarDays} title="No recent activity" message="New member and group updates will appear here." />
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  )
}

export default AgentDashboardPage

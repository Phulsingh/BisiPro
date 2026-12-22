import { useCallback, useEffect, useState, type ElementType, type ReactNode } from "react"
import { Link } from "react-router-dom"
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  FileCheck2,
  Layers,
  RefreshCw,
  Search,
  Users,
} from "lucide-react"

import {
  UserDashboardService,
  type UserDashboardActivity,
  type UserDashboardData,
} from "@/services/userDashboardService"
import { cn, formatCurrency, greetingForNow } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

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

const humaniseStatus = (status: string) =>
  status.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[-_]/g, " ")

const kycAppearance = (status: string) => {
  const normalised = status.trim().toLowerCase()

  if (["approved", "verified", "complete", "completed"].includes(normalised)) {
    return { label: humaniseStatus(status), className: "border-[#c3e4ba] bg-[#e2f1df] text-[#056c5c]", message: "Your identity verification is complete." }
  }

  if (["pending", "inreview", "underreview"].includes(normalised)) {
    return { label: humaniseStatus(status), className: "border-amber-200 bg-amber-50 text-amber-700", message: "Your KYC submission is being reviewed." }
  }

  if (["rejected", "failed"].includes(normalised)) {
    return { label: humaniseStatus(status), className: "border-red-200 bg-red-50 text-red-700", message: "Your KYC needs attention before it can be approved." }
  }

  return { label: humaniseStatus(status || "Not started"), className: "border-gray-200 bg-gray-100 text-gray-600", message: "Complete KYC to keep your account ready for savings groups." }
}

const MetricCard = ({
  icon: Icon,
  label,
  value,
  caption,
  progress,
}: {
  icon: ElementType
  label: string
  value: ReactNode
  caption: string
  progress: number
}) => (
  <div className="rounded-xl border border-brand bg-white p-5 shadow-sm transition-colors hover:border-[#078a76]/40">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-medium text-[#788b83]">{label}</p>
        <p className="mt-1.5 text-3xl font-bold tracking-tight text-brand-ink">{value}</p>
      </div>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#c3e4ba]/40 bg-[#e2f1df]/70 text-[#056c5c]">
        <Icon className="size-5" />
      </span>
    </div>
    <div className="mt-4">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#eef2ef]">
        <div className="h-full rounded-full bg-[#078a76] transition-all duration-500" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
      </div>
      <p className="mt-2 text-xs text-[#60736c]">{caption}</p>
    </div>
  </div>
)

const EmptyState = ({ icon: Icon, title, message }: { icon: ElementType; title: string; message: string }) => (
  <div className="flex min-h-52 flex-col items-center justify-center rounded-xl border border-dashed border-[#cedbd3] bg-[#f5f7f3]/40 p-8 text-center">
    <span className="mb-3 flex size-10 items-center justify-center rounded-full border border-[#cedbd3] bg-white text-[#078a76]">
      <Icon className="size-5" />
    </span>
    <p className="text-sm font-semibold text-brand-ink">{title}</p>
    <p className="mt-1 max-w-xs text-xs text-[#60736c]">{message}</p>
  </div>
)

const ActivityItem = ({ activity }: { activity: UserDashboardActivity }) => {
  const content = (
    <>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[#c3e4ba]/40 bg-[#e2f1df]/70 text-[#056c5c]">
        <Activity className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm leading-5 text-[#29463f]">{activity.message}</span>
        <span className="mt-1 flex items-center gap-1 text-xs text-[#788b83]">
          <Clock3 className="size-3" />
          {formatActivityTime(activity.createdAt)}
        </span>
      </span>
      {activity.groupId && <ChevronRight className="mt-2 size-4 shrink-0 text-[#a0b0aa]" />}
    </>
  )

  const className = "flex gap-3 rounded-xl p-2.5 transition-colors"

  return activity.groupId ? (
    <Link to={`/groups/${encodeURIComponent(activity.groupId)}`} className={`${className} hover:bg-[#f5f7f3]/70`}>
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  )
}

const RequestCount = ({ label, count, tone = "default" }: { label: string; count: number; tone?: "default" | "success" | "danger" }) => (
  <div className="rounded-xl border border-[#d9e2dc] bg-[#f8faf8] p-3">
    <p className="text-xs font-medium text-[#788b83]">{label}</p>
    <p className={cn("mt-1 text-xl font-bold", tone === "success" ? "text-[#056c5c]" : tone === "danger" ? "text-red-600" : "text-[#183630]")}>{count}</p>
  </div>
)

const UserDashboardPage = () => {
  const [dashboard, setDashboard] = useState<UserDashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await UserDashboardService.getUserDashboard()

      if (response?.isSuccess && response.data) {
        setDashboard(response.data)
      } else {
        setError(response?.error || "Failed to fetch your dashboard data.")
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred while fetching the dashboard."
      console.error("Error fetching user dashboard:", err)
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchDashboard()
  }, [fetchDashboard])

  const firstName = dashboard?.fullName?.trim().split(/\s+/)[0] || "there"
  const activeGroupShare = percentOf(dashboard?.activeGroups ?? 0, dashboard?.totalJoinedGroups ?? 0)
  const handledRequests = (dashboard?.approvedJoinRequests ?? 0) + (dashboard?.rejectedJoinRequests ?? 0) + (dashboard?.cancelledJoinRequests ?? 0)
  const requestTotal = handledRequests + (dashboard?.pendingJoinRequests ?? 0)
  const requestProgress = percentOf(handledRequests, requestTotal)
  const kyc = kycAppearance(dashboard?.kycStatus ?? "Not started")

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-page-title font-bold tracking-tight text-brand-ink">{greetingForNow()}, {firstName}</h1>
          <p className="mt-1 text-sm text-[#60736c]">Keep track of your savings groups, contributions, and requests in one place.</p>
        </div>
        <Button onClick={fetchDashboard} disabled={loading} variant="outline" className="h-10 cursor-pointer gap-2 rounded-xl border-[#cedbd3] bg-white px-4 text-[#29463f] hover:bg-[#f5f7f3] sm:self-center">
          <RefreshCw className={cn("size-4", loading && "animate-spin")} />
          <span>Refresh</span>
        </Button>
      </div>

      {error ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/50 p-8 text-center text-red-800">
          <AlertTriangle className="mb-3 size-10 text-red-600" />
          <h2 className="text-lg font-bold">Failed to Load Dashboard</h2>
          <p className="mt-1 max-w-md text-sm text-red-700/80">{error}</p>
          <Button onClick={fetchDashboard} variant="outline" className="mt-4 cursor-pointer rounded-xl border-red-200 bg-white text-red-800 hover:bg-red-50">Try Again</Button>
        </div>
      ) : loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="rounded-xl border border-brand bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between"><div className="space-y-2"><Skeleton className="h-3 w-28" /><Skeleton className="h-8 w-20" /></div><Skeleton className="size-10 rounded-xl" /></div>
                <Skeleton className="mt-4 h-1.5 w-full rounded-full" /><Skeleton className="mt-2 h-3 w-32" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(20rem,1fr)]"><Skeleton className="h-96 rounded-xl" /><Skeleton className="h-96 rounded-xl" /></div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard icon={Layers} label="Joined Groups" value={dashboard?.totalJoinedGroups ?? 0} progress={activeGroupShare} caption={`${dashboard?.activeGroups ?? 0} active · ${dashboard?.inactiveGroups ?? 0} inactive`} />
            <MetricCard icon={CheckCircle2} label="Active Groups" value={dashboard?.activeGroups ?? 0} progress={activeGroupShare} caption={`${activeGroupShare}% of your joined groups`} />
            <MetricCard icon={CircleDollarSign} label="Monthly Contribution" value={formatCurrency(dashboard?.totalMonthlyContribution ?? 0)} progress={activeGroupShare} caption="Across your active savings groups" />
            <MetricCard icon={Users} label="Pending Requests" value={dashboard?.pendingJoinRequests ?? 0} progress={requestProgress} caption={`${handledRequests} requests already resolved`} />
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(20rem,1fr)]">
            <section className="flex flex-col rounded-xl border border-brand bg-white shadow-sm">
              <div className="flex items-start justify-between gap-4 p-5">
                <div>
                  <h2 className="text-base font-bold text-brand-ink">Recent Activity</h2>
                  <p className="mt-0.5 text-xs text-[#60736c]">Your latest group requests and account updates.</p>
                </div>
                <Link to="/groups" className="shrink-0 text-sm font-semibold text-[#078a76] hover:text-[#056c5c]">Explore groups</Link>
              </div>
              <div className="h-px bg-[#d9e2dc]" />
              <div className="flex-1 space-y-1 p-3">
                {dashboard?.recentActivities?.length ? dashboard.recentActivities.map((activity) => <ActivityItem key={activity.id} activity={activity} />) : <EmptyState icon={CalendarDays} title="No recent activity" message="Your savings group and account updates will appear here." />}
              </div>
            </section>

            <div className="space-y-6">
              <section className="rounded-xl border border-brand bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-base font-bold text-brand-ink">KYC Status</h2>
                    <p className="mt-0.5 text-xs text-[#60736c]">Identity verification for your account.</p>
                  </div>
                  <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold", kyc.className)}><FileCheck2 className="size-3.5" />{kyc.label}</span>
                </div>
                <p className="mt-5 text-sm leading-6 text-[#60736c]">{kyc.message}</p>
                <Link to="/profile" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#078a76] hover:text-[#056c5c]">View profile <ArrowRight className="size-4" /></Link>
              </section>

              <section className="rounded-xl border border-brand bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div><h2 className="text-base font-bold text-brand-ink">Join Requests</h2><p className="mt-0.5 text-xs text-[#60736c]">A summary of your group applications.</p></div>
                  <Search className="size-5 text-[#078a76]" />
                </div>
                <div className="mt-5 grid grid-cols-3 gap-3"><RequestCount label="Approved" count={dashboard?.approvedJoinRequests ?? 0} tone="success" /><RequestCount label="Rejected" count={dashboard?.rejectedJoinRequests ?? 0} tone="danger" /><RequestCount label="Cancelled" count={dashboard?.cancelledJoinRequests ?? 0} /></div>
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default UserDashboardPage

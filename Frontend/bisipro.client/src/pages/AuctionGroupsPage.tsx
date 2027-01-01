import { useCallback, useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { AlertTriangle, ArrowRight, CalendarDays, Gavel, RefreshCw, Repeat } from "lucide-react"

import { AuctionStatusBadge } from "@/components/AuctionStatusBadge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/context/authContext"
import { normaliseRole } from "@/layouts/NavConfig"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatDateAndTime, getInitials } from "@/lib/utils"
import { auctionService, type AuctionGroup } from "@/services/auctionService"

const LOAD_ERROR = "Unable to load the auctions. Please try again."

/** The Auction groups the signed-in user can open: all for the Admin, their own for a user. */
const AuctionGroupsPage = () => {
  const { user } = useAuth()
  const isAdmin = normaliseRole(user?.role) === "admin"

  const [groups, setGroups] = useState<AuctionGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchGroups = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await auctionService.getGroups()

      if (!response.isSuccess || !response.data) {
        setError(response.error || LOAD_ERROR)
        return
      }

      setGroups(response.data)
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, LOAD_ERROR))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchGroups()
  }, [fetchGroups])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-page-title font-bold tracking-tight text-brand-ink">Auctions</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {isAdmin
              ? "Every Auction group and its next auction. You can start an auction only on its auction day."
              : "Your Auction groups. Open a group to watch the auction and place your boli."}
          </p>
        </div>
        <Button variant="outline" onClick={fetchGroups} disabled={loading} className="h-10 gap-2 self-start rounded-xl border-border bg-surface px-4 font-semibold text-ink-soft sm:self-center">
          <RefreshCw className="size-4" /> Refresh
        </Button>
      </div>

      {error ? (
        <div role="alert" className="flex flex-col items-center rounded-xl border border-red-200 bg-red-50/50 p-8 text-center text-red-800">
          <AlertTriangle className="mb-3 size-9" />
          <h2 className="text-lg font-bold">Unable to load the auctions</h2>
          <p className="mt-1 text-sm">{error}</p>
          <Button variant="outline" onClick={fetchGroups} className="mt-4 rounded-xl"><RefreshCw className="size-4" />Try again</Button>
        </div>
      ) : loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Loading the auctions">
          {Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className="h-48 rounded-xl" />)}
        </div>
      ) : groups.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-surface p-12 text-center">
          <Gavel className="mb-4 size-9 text-teal" />
          <h2 className="text-lg font-bold text-brand-ink">No auctions yet</h2>
          <p className="mt-1 max-w-sm text-sm text-ink-muted">
            {isAdmin ? "Create a group of type Auction to run auctions." : "You are not in a group of type Auction yet."}
          </p>
          <Link to="/groups" className="mt-5 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-teal hover:bg-tint">
            {isAdmin ? "Go to groups" : "Explore groups"}
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((group) => <AuctionGroupCard key={group.groupId} group={group} />)}
        </div>
      )}
    </div>
  )
}

function AuctionGroupCard({ group }: { group: AuctionGroup }) {
  return (
    <article className="flex flex-col rounded-xl border border-brand bg-surface p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-tint text-sm font-bold text-teal-strong">{getInitials(group.groupName || "Group")}</span>
        <h2 className="min-w-0 flex-1 self-center font-bold break-words text-brand-ink">{group.groupName}</h2>
        <AuctionStatusBadge status={group.status} isToday={group.isToday} />
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-canvas/70 p-3">
        <div>
          <dt className="flex items-center gap-1.5 text-xs text-ink-subtle"><CalendarDays className="size-4" />Auction date</dt>
          <dd className="mt-1 font-semibold text-ink">{group.auctionDate ? formatDateAndTime(group.auctionDate, group.chittiTime) : "No more auctions"}</dd>
        </div>
        <div>
          <dt className="flex items-center gap-1.5 text-xs text-ink-subtle"><Repeat className="size-4" />Cycle</dt>
          <dd className="mt-1 font-semibold text-ink">{group.cycle} of {group.totalCycles}</dd>
        </div>
      </dl>

      <Link to={`/auctions/${encodeURIComponent(group.groupId)}`} aria-label={`Open the auction of ${group.groupName}`} className="mt-4 inline-flex items-center gap-1 self-start text-sm font-semibold text-teal hover:text-teal-strong">
        Open auction <ArrowRight className="size-4" />
      </Link>
    </article>
  )
}

export default AuctionGroupsPage

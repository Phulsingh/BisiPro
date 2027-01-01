import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { AlarmClock, AlertTriangle, ArrowRight, CalendarDays, ChevronDown, Gavel, RefreshCw, RotateCcw, Search, Users, Wallet } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { BisiType } from "@/enums/enum"
import { useDebounce } from "@/hooks/useDebouce"
import { cn, formatCurrency, formatDate, formatTime, getInitials } from "@/lib/utils"
import { groupService, type MyGroup } from "@/services/groupService"

const bisiTypeLabels: Record<BisiType, string> = {
  [BisiType.FixedRotation]: "Fixed Rotation",
  [BisiType.Auction]: "Auction",
  [BisiType.LuckyDraw]: "Lucky Draw",
  [BisiType.ManualSelection]: "Manual Selection",
}

const selectClassName = "h-10 w-full cursor-pointer appearance-none rounded-xl border border-border bg-canvas/50 py-1.5 pr-9 pl-3 text-sm text-ink outline-none focus:border-ring focus:ring-3 focus:ring-ring/50"

function MyGroupsPage() {
  const [search, setSearch] = useState("")
  const debouncedSearch = useDebounce(search, 300)
  const [bisiType, setBisiType] = useState<BisiType | undefined>()
  const [isActive, setIsActive] = useState<boolean | undefined>()
  const [pageNumber, setPageNumber] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [groups, setGroups] = useState<MyGroup[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function loadGroups() {
      setLoading(true)
      setError(null)
      try {
        const response = await groupService.getMyGroups({
          pageNumber,
          pageSize,
          search: debouncedSearch.trim() || undefined,
          isActive,
          bisiType,
        })
        if (cancelled) return
        if (!response?.isSuccess || !response.data || !Array.isArray(response.data.data)) {
          setError(response?.error || "Unable to load your groups.")
          return
        }

        const pages = Math.max(1, response.data.totalPages)
        if (pageNumber > pages) {
          setPageNumber(pages)
          return
        }
        setGroups(response.data.data)
        setTotalCount(response.data.totalCount)
        setTotalPages(pages)
      } catch (loadError: unknown) {
        if (cancelled) return
        console.error("Error loading my groups:", loadError)
        setError(loadError instanceof Error ? loadError.message : "Unable to load your groups.")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadGroups()
    return () => { cancelled = true }
  }, [debouncedSearch, isActive, bisiType, pageNumber, pageSize, retry])

  const hasFilters = Boolean(search.trim()) || bisiType !== undefined || isActive !== undefined
  const resetFilters = () => {
    setSearch("")
    setBisiType(undefined)
    setIsActive(undefined)
    setPageNumber(1)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-page-title font-bold tracking-tight text-brand-ink">My Groups</h1>
          <p className="mt-1 text-sm text-ink-muted">View the savings groups you have joined and your membership details.</p>
        </div>
        <Link to="/groups" className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-hover sm:self-center">
          Explore groups <ArrowRight className="size-4" />
        </Link>
      </div>

      <div className="rounded-xl border border-brand bg-surface p-4 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-3 left-3 size-4 text-ink-subtle" />
            <Input type="search" aria-label="Search my groups" placeholder="Search by group name..." value={search} onChange={(event) => { setSearch(event.target.value); setPageNumber(1) }} className="h-10 rounded-xl border-border bg-canvas/50 pl-9" />
          </div>
          <div className="relative w-full md:w-52">
            <select aria-label="Filter by group type" className={selectClassName} value={bisiType ?? ""} onChange={(event) => { setBisiType(event.target.value ? Number(event.target.value) as BisiType : undefined); setPageNumber(1) }}>
              <option value="">All group types</option>
              {Object.entries(bisiTypeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute top-3 right-3 size-4 text-ink-subtle" />
          </div>
          <div className="relative w-full md:w-44">
            <select aria-label="Filter by membership status" className={selectClassName} value={isActive === undefined ? "" : String(isActive)} onChange={(event) => { setIsActive(event.target.value === "" ? undefined : event.target.value === "true"); setPageNumber(1) }}>
              <option value="">All statuses</option><option value="true">Active</option><option value="false">Inactive</option>
            </select>
            <ChevronDown className="pointer-events-none absolute top-3 right-3 size-4 text-ink-subtle" />
          </div>
          {hasFilters && <Button variant="ghost" onClick={resetFilters} className="h-10 rounded-xl text-teal hover:bg-tint"><RotateCcw className="size-4" />Reset</Button>}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Loading your groups">{Array.from({ length: 3 }, (_, index) => <div key={index} className="space-y-4 rounded-xl border border-brand bg-surface p-5"><Skeleton className="h-6 w-2/3" /><Skeleton className="h-4 w-1/2" /><Skeleton className="h-20 w-full" /><Skeleton className="h-8 w-28" /></div>)}</div>
      ) : error ? (
        <div role="alert" className="flex flex-col items-center rounded-xl border border-red-200 bg-red-50/50 p-8 text-center text-red-800"><AlertTriangle className="mb-3 size-9" /><h2 className="text-lg font-bold">Unable to load your groups</h2><p className="mt-1 text-sm">{error}</p><Button variant="outline" onClick={() => setRetry((current) => current + 1)} className="mt-4 rounded-xl"><RefreshCw className="size-4" />Try again</Button></div>
      ) : groups.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-surface p-12 text-center"><Users className="mb-4 size-9 text-teal" /><h2 className="text-lg font-bold text-brand-ink">No groups found</h2><p className="mt-1 max-w-sm text-sm text-ink-muted">{hasFilters ? "No joined groups match your filters." : "You haven't joined any groups yet. Explore groups to find one to join."}</p>{hasFilters ? <Button variant="outline" onClick={resetFilters} className="mt-5 rounded-xl text-teal">Reset filters</Button> : <Link to="/groups" className="mt-5 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-teal hover:bg-tint">Explore groups</Link>}</div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{groups.map((group) => <MyGroupCard key={group.groupMemberId} group={group} />)}</div>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-brand bg-surface p-4 text-sm text-ink-muted shadow-sm">
            <span>Showing {(pageNumber - 1) * pageSize + 1}–{Math.min(pageNumber * pageSize, totalCount)} of {totalCount} groups</span>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2">Per page <select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPageNumber(1) }} className="rounded-lg border border-border bg-surface px-2 py-1"><option value={5}>5</option><option value={10}>10</option><option value={20}>20</option><option value={50}>50</option></select></label>
              <Button variant="outline" onClick={() => setPageNumber((page) => page - 1)} disabled={pageNumber <= 1}>Previous</Button>
              <span>Page {pageNumber} of {totalPages}</span>
              <Button variant="outline" onClick={() => setPageNumber((page) => page + 1)} disabled={pageNumber >= totalPages}>Next</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function MyGroupCard({ group }: { group: MyGroup }) {
  return (
    <article className="flex flex-col rounded-xl border border-brand bg-surface p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-tint text-sm font-bold text-teal-strong">{getInitials(group.groupName || "Group")}</span>
        <div className="min-w-0 flex-1"><h2 className="break-words font-bold text-brand-ink">{group.groupName}</h2><p className="mt-1 text-xs font-medium text-ink-muted">{bisiTypeLabels[group.bisiType] ?? `Type ${group.bisiType}`}</p></div>
        <StatusBadge active={group.isActive} label={group.isActive ? "Active" : "Inactive"} />
      </div>
      {group.description && <p className="mt-4 line-clamp-2 text-sm text-ink-muted">{group.description}</p>}
      <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-canvas/70 p-3">
        <Detail icon={<Wallet className="size-4" />} label="Your payable amount" value={formatCurrency(group.payableAmount)} />
        <Detail icon={<Users className="size-4" />} label="Members" value={`${group.joinedMembers} / ${group.totalMembers}`} />
        <Detail icon={<CalendarDays className="size-4" />} label="Joined" value={formatDate(group.joinedDate)} />
        <Detail icon={<CalendarDays className="size-4" />} label="Collection day" value={`Day ${group.collectionDay}`} />
        {group.auctionDay !== null && <Detail icon={<Gavel className="size-4" />} label="Auction day" value={`Day ${group.auctionDay}`} />}
        {group.chittiTime && <Detail icon={<AlarmClock className="size-4" />} label="Chitti time" value={formatTime(group.chittiTime)} />}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted"><span>Group: <strong>{group.isGroupActive ? "Active" : "Inactive"}</strong></span><span>Membership: <strong>{group.isMembershipActive ? "Active" : "Inactive"}</strong></span>{group.exitDate && <span>Exited: <strong>{formatDate(group.exitDate)}</strong></span>}</div>
      <Link to={`/groups/${encodeURIComponent(group.groupId)}`} className="mt-4 inline-flex items-center gap-1 self-start text-sm font-semibold text-teal hover:text-teal-strong">View group <ArrowRight className="size-4" /></Link>
    </article>
  )
}

function Detail({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div><p className="flex items-center gap-1.5 text-xs text-ink-subtle">{icon}{label}</p><p className="mt-1 font-semibold text-ink">{value}</p></div>
}

function StatusBadge({ active, label }: { active: boolean; label: string }) {
  return <span className={cn("rounded-full border px-2.5 py-1 text-xs font-semibold", active ? "border-leaf bg-tint text-teal-strong" : "border-gray-200 bg-gray-100 text-gray-600")}>{label}</span>
}

export default MyGroupsPage

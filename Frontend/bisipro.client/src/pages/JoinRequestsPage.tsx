import { useCallback, useEffect, useMemo, useState } from "react"
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Mail,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useDebounce } from "@/hooks/useDebouce"
import { JoinRequestStatus, KycStatus } from "@/enums/enum"
import { cn, formatDate, getInitials } from "@/lib/utils"
import { groupService, type GroupDropdownItem } from "@/services/groupService"
import { joinGroupService, type JoinRequest } from "@/services/joinGroupService"

type SortColumn = "fullName" | "groupName" | "kycStatus" | "requestedAt" | "status"

const JOIN_REQUEST_STATUSES = [
  { value: JoinRequestStatus.Pending, label: "Pending" },
  { value: JoinRequestStatus.Approved, label: "Approved" },
  { value: JoinRequestStatus.Rejected, label: "Rejected" },
  { value: JoinRequestStatus.Cancelled, label: "Cancelled" },
] as const

const getStatusDetails = (status: number) => {
  switch (status) {
    case JoinRequestStatus.Pending:
      return { label: "Pending", className: "border-amber-200 bg-amber-50 text-amber-700", icon: Clock3 }
    case JoinRequestStatus.Approved:
      return { label: "Approved", className: "border-[#c3e4ba]/50 bg-[#e2f1df] text-[#056c5c]", icon: CheckCircle2 }
    case JoinRequestStatus.Rejected:
      return { label: "Rejected", className: "border-red-200 bg-red-50 text-red-700", icon: XCircle }
    case JoinRequestStatus.Cancelled:
      return { label: "Cancelled", className: "border-gray-200 bg-gray-100 text-gray-600", icon: XCircle }
    default:
      return { label: `Status ${status}`, className: "border-gray-200 bg-gray-100 text-gray-600", icon: Clock3 }
  }
}

const StatusBadge = ({ status }: { status: number }) => {
  const details = getStatusDetails(status)
  const Icon = details.icon

  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold", details.className)}>
      <Icon className="size-3.5" />
      {details.label}
    </span>
  )
}

const getKycLabel = (status: number) => {
  switch (status) {
    case KycStatus.NotStarted:
      return "Not started"
    case KycStatus.Pending:
      return "Pending"
    case KycStatus.Completed:
      return "Completed"
    case KycStatus.Rejected:
      return "Rejected"
    default:
      return `Status ${status}`
  }
}

const KycBadge = ({ status }: { status: KycStatus }) => {
  const isVerified = status === KycStatus.Completed
  const isNotStarted = status === KycStatus.NotStarted
  const isRejected = status === KycStatus.Rejected

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        isVerified && "border-[#c3e4ba]/50 bg-[#e2f1df] text-[#056c5c]",
        isNotStarted && "border-gray-200 bg-gray-100 text-gray-600",
        isRejected && "border-red-200 bg-red-50 text-red-700",
        !isVerified && !isNotStarted && !isRejected && "border-amber-200 bg-amber-50 text-amber-700"
      )}
    >
      <ShieldCheck className="size-3.5" />
      {getKycLabel(status)}
    </span>
  )
}

const hasCompletedKyc = (status: KycStatus) => status === KycStatus.Completed

const getPageNumbers = (currentPage: number, totalPages: number): Array<number | "ellipsis"> => {
  if (totalPages <= 5) return Array.from({ length: totalPages }, (_, index) => index + 1)

  const pages: Array<number | "ellipsis"> = [1]
  const left = Math.max(2, currentPage - 1)
  const right = Math.min(totalPages - 1, currentPage + 1)

  if (left > 2) pages.push("ellipsis")
  for (let page = left; page <= right; page += 1) pages.push(page)
  if (right < totalPages - 1) pages.push("ellipsis")
  pages.push(totalPages)
  return pages
}

const JoinRequestsPage = () => {
  const [search, setSearch] = useState("")
  const debouncedSearch = useDebounce(search, 300)
  const [groupId, setGroupId] = useState<string>()
  const [status, setStatus] = useState<number>()
  const [pageNumber, setPageNumber] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [sortBy, setSortBy] = useState<SortColumn>("requestedAt")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")
  const [requests, setRequests] = useState<JoinRequest[]>([])
  const [groups, setGroups] = useState<GroupDropdownItem[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionRequestId, setActionRequestId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionNotice, setActionNotice] = useState<string | null>(null)
  const [requestToReject, setRequestToReject] = useState<JoinRequest | null>(null)
  const [rejectionReason, setRejectionReason] = useState("")
  const [rejectionError, setRejectionError] = useState<string | null>(null)

  const fetchRequests = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await joinGroupService.getAllJoinRequests({
        search: debouncedSearch || undefined,
        groupId,
        status,
        pageNumber,
        pageSize,
      })

      if (!response?.isSuccess || !response.data || !Array.isArray(response.data.data)) {
        setRequests([])
        setTotalCount(0)
        setTotalPages(1)
        setError(response?.error || "Failed to load join requests.")
        return
      }

      setRequests(response.data.data)
      setTotalCount(response.data.totalCount)
      setTotalPages(Math.max(response.data.totalPages, 1))
    } catch (requestError: unknown) {
      console.error("Error fetching join requests:", requestError)
      setError(requestError instanceof Error ? requestError.message : "An unexpected error occurred while loading join requests.")
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, groupId, pageNumber, pageSize, status])

  useEffect(() => {
    fetchRequests()
  }, [fetchRequests])

  useEffect(() => {
    let cancelled = false

    const loadGroups = async () => {
      try {
        const response = await groupService.getGroupDropdown()
        if (!cancelled && response?.isSuccess) setGroups(response.data || [])
      } catch (loadError) {
        console.error("Error fetching group dropdown:", loadError)
      }
    }

    loadGroups()
    return () => {
      cancelled = true
    }
  }, [])

  const sortedRequests = useMemo(() => {
    const rows = [...requests]
    rows.sort((left, right) => {
      let result = 0
      switch (sortBy) {
        case "groupName":
          result = left.groupName.localeCompare(right.groupName)
          break
        case "kycStatus":
          result = getKycLabel(left.kycStatus).localeCompare(getKycLabel(right.kycStatus))
          break
        case "status":
          result = left.joinRequestStatus - right.joinRequestStatus
          break
        case "requestedAt":
          result = new Date(left.requestedAt).getTime() - new Date(right.requestedAt).getTime()
          break
        default:
          result = left.fullName.localeCompare(right.fullName)
      }
      return sortOrder === "asc" ? result : -result
    })
    return rows
  }, [requests, sortBy, sortOrder])

  const hasFilters = Boolean(search) || groupId !== undefined || status !== undefined
  const pendingOnPage = useMemo(() => requests.filter((request) => request.joinRequestStatus === JoinRequestStatus.Pending).length, [requests])
  const paginationPages = getPageNumbers(pageNumber, totalPages)

  const handleSort = (column: SortColumn) => {
    if (sortBy === column) {
      setSortOrder((current) => (current === "asc" ? "desc" : "asc"))
    } else {
      setSortBy(column)
      setSortOrder("asc")
    }
  }

  const resetFilters = () => {
    setSearch("")
    setGroupId(undefined)
    setStatus(undefined)
    setPageNumber(1)
  }

  const renderSortIcon = (column: SortColumn) => {
    if (sortBy !== column) return <ArrowUpDown className="size-3.5 text-[#94a39d] opacity-50" />
    return sortOrder === "asc" ? <ArrowUp className="size-3.5 text-[#078a76]" /> : <ArrowDown className="size-3.5 text-[#078a76]" />
  }

  const handleApprove = async (request: JoinRequest) => {
    if (request.joinRequestStatus !== JoinRequestStatus.Pending || !hasCompletedKyc(request.kycStatus)) return

    try {
      setActionRequestId(request.id)
      setActionError(null)
      setActionNotice(null)

      const response = await joinGroupService.approveJoinRequest(request.id)
      if (!response?.isSuccess) {
        setActionError(response?.error || "Unable to approve this join request.")
        return
      }

      setActionNotice(`${request.fullName || "Applicant"} has been approved.`)
      await fetchRequests()
    } catch (requestError: unknown) {
      console.error("Error approving join request:", requestError)
      setActionError(requestError instanceof Error ? requestError.message : "Unable to approve this join request.")
    } finally {
      setActionRequestId(null)
    }
  }

  const openRejectDialog = (request: JoinRequest) => {
    setActionError(null)
    setActionNotice(null)
    setRejectionError(null)
    setRejectionReason("")
    setRequestToReject(request)
  }

  const closeRejectDialog = () => {
    if (actionRequestId) return
    setRequestToReject(null)
    setRejectionReason("")
    setRejectionError(null)
  }

  const handleReject = async () => {
    if (!requestToReject || requestToReject.joinRequestStatus !== JoinRequestStatus.Pending) return

    const trimmedReason = rejectionReason.trim()
    if (!trimmedReason) {
      setRejectionError("A rejection reason is required.")
      return
    }

    try {
      setActionRequestId(requestToReject.id)
      setActionError(null)
      setRejectionError(null)

      const response = await joinGroupService.rejectJoinRequest(requestToReject.id, { rejectionReason: trimmedReason })
      if (!response?.isSuccess) {
        setRejectionError(response?.error || "Unable to reject this join request.")
        return
      }

      setActionNotice(`${requestToReject.fullName || "Applicant"}'s request has been rejected.`)
      setRequestToReject(null)
      setRejectionReason("")
      await fetchRequests()
    } catch (requestError: unknown) {
      console.error("Error rejecting join request:", requestError)
      setRejectionError(requestError instanceof Error ? requestError.message : "Unable to reject this join request.")
    } finally {
      setActionRequestId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-page-title font-bold tracking-tight text-brand-ink">Join Requests</h1>
          <p className="mt-1 text-sm text-[#60736c]">Review requests from people who want to join your savings groups.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:self-center">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#c3e4ba]/40 bg-[#e2f1df]/60 px-3 py-2 text-xs font-semibold text-[#056c5c]">
            <UserPlus className="size-3.5" />
            <span>{totalCount} total</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
            <Clock3 className="size-3.5" />
            <span>{pendingOnPage} pending on page</span>
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-brand bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-3 left-3 size-4 text-[#788b83]" />
            <Input
              type="search"
              placeholder="Search by name, email, or phone number..."
              className="h-10 w-full rounded-xl border-[#cedbd3] bg-[#f5f7f3]/50 pl-9 text-[#183630] placeholder:text-[#788b83] focus:bg-white"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPageNumber(1)
              }}
            />
            {search && (
              <button type="button" onClick={() => setSearch("")} className="absolute top-3 right-3 text-[#788b83] transition-colors hover:text-[#183630]" aria-label="Clear join-request search">
                <X className="size-4" />
              </button>
            )}
          </div>

          <FilterSelect value={groupId ?? ""} onChange={(value) => { setGroupId(value || undefined); setPageNumber(1) }} className="md:w-56">
            <option value="">All groups</option>
            {groups.map((group) => <option key={group.id} value={group.id}>{group.groupName}</option>)}
          </FilterSelect>

          <FilterSelect value={status === undefined ? "" : String(status)} onChange={(value) => { setStatus(value ? Number(value) : undefined); setPageNumber(1) }} className="md:w-44">
            <option value="">All statuses</option>
            {JOIN_REQUEST_STATUSES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </FilterSelect>

          {hasFilters && (
            <Button variant="ghost" onClick={resetFilters} className="h-10 rounded-xl px-3 text-[#078a76] hover:bg-[#e2f1df] hover:text-[#056c5c]">
              <RotateCcw className="size-4" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {actionNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-[#c3e4ba] bg-[#e2f1df]/70 px-4 py-3 text-sm font-medium text-[#056c5c]" role="status">
          <CheckCircle2 className="size-4" />
          {actionNotice}
        </div>
      )}

      {actionError && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50/50 px-4 py-3 text-sm font-medium text-red-800" role="alert">
          <AlertTriangle className="size-4 text-red-600" />
          {actionError}
        </div>
      )}

      {error ? (
        <FailureState error={error} onRetry={fetchRequests} />
      ) : loading ? (
        <LoadingState pageSize={pageSize} />
      ) : requests.length === 0 ? (
        <EmptyState hasFilters={hasFilters} onReset={resetFilters} />
      ) : (
        <div className="space-y-4">
          <div className="hidden overflow-hidden rounded-xl border border-brand bg-white shadow-sm lg:block">
            <Table>
              <TableHeader className="bg-[#f5f7f3]/50">
                <TableRow>
                  <SortableHead label="Applicant" column="fullName" icon={renderSortIcon("fullName")} onSort={handleSort} className="w-[260px]" />
                  <SortableHead label="Group" column="groupName" icon={renderSortIcon("groupName")} onSort={handleSort} />
                  <SortableHead label="KYC" column="kycStatus" icon={renderSortIcon("kycStatus")} onSort={handleSort} />
                  <SortableHead label="Requested" column="requestedAt" icon={renderSortIcon("requestedAt")} onSort={handleSort} />
                  <SortableHead label="Request status" column="status" icon={renderSortIcon("status")} onSort={handleSort} className="w-[145px]" />
                  <TableHead className="w-[180px] font-semibold text-brand-ink">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-[#d9e2dc]">
                {sortedRequests.map((request) => <RequestRow key={request.id} request={request} actionRequestId={actionRequestId} onApprove={handleApprove} onReject={openRejectDialog} />)}
              </TableBody>
            </Table>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:hidden">
            {sortedRequests.map((request) => <RequestCard key={request.id} request={request} actionRequestId={actionRequestId} onApprove={handleApprove} onReject={openRejectDialog} />)}
          </div>

          <div className="flex flex-col gap-4 rounded-xl border border-brand bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#60736c] sm:text-sm">
              <span>Showing <span className="font-semibold text-brand-ink">{(pageNumber - 1) * pageSize + 1}</span> to <span className="font-semibold text-brand-ink">{Math.min(pageNumber * pageSize, totalCount)}</span> of <span className="font-semibold text-brand-ink">{totalCount}</span> requests</span>
              <label className="flex items-center gap-2">
                Rows per page:
                <span className="relative">
                  <select className="h-8 cursor-pointer appearance-none rounded-lg border border-[#cedbd3] bg-[#f5f7f3]/50 py-0.5 pr-6 pl-2 text-xs text-[#183630] outline-none" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPageNumber(1) }}>
                    <option value={5}>5</option><option value={10}>10</option><option value={20}>20</option><option value={50}>50</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute top-2 right-1.5 size-3.5 text-[#788b83]" />
                </span>
              </label>
            </div>
            <Pagination className="mx-0 w-auto">
              <PaginationContent>
                <PaginationItem><PaginationPrevious href="#" onClick={(event) => { event.preventDefault(); setPageNumber((current) => Math.max(1, current - 1)) }} className={cn("h-8 cursor-pointer rounded-lg px-2 text-xs", pageNumber === 1 && "pointer-events-none opacity-40")} /></PaginationItem>
                {paginationPages.map((page, index) => <PaginationItem key={`${page}-${index}`}>{page === "ellipsis" ? <PaginationEllipsis /> : <PaginationLink href="#" isActive={page === pageNumber} onClick={(event) => { event.preventDefault(); setPageNumber(page) }} className="h-8 min-w-8 cursor-pointer rounded-lg text-xs">{page}</PaginationLink>}</PaginationItem>)}
                <PaginationItem><PaginationNext href="#" onClick={(event) => { event.preventDefault(); setPageNumber((current) => Math.min(totalPages, current + 1)) }} className={cn("h-8 cursor-pointer rounded-lg px-2 text-xs", pageNumber === totalPages && "pointer-events-none opacity-40")} /></PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </div>
      )}

      <Dialog open={Boolean(requestToReject)} onOpenChange={(open) => { if (!open) closeRejectDialog() }}>
        <DialogContent showCloseButton={!actionRequestId} className="gap-0 overflow-hidden p-0 sm:max-w-md">
          <DialogHeader className="border-b border-[#e4ebe6] px-6 pt-6 pb-5">
            <DialogTitle className="text-lg font-bold text-[#183630]">Reject join request</DialogTitle>
            <DialogDescription className="leading-5 text-[#60736c]">
              Tell {requestToReject?.fullName || "the applicant"} why their request cannot be approved.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 px-6 py-5">
            <label htmlFor="rejection-reason" className="text-sm font-semibold text-[#29463f]">Rejection reason</label>
            <Textarea
              id="rejection-reason"
              value={rejectionReason}
              onChange={(event) => setRejectionReason(event.target.value)}
              placeholder="Enter a clear reason for rejecting this request..."
              disabled={Boolean(actionRequestId)}
              aria-invalid={Boolean(rejectionError)}
            />
            {rejectionError && <p className="text-sm font-medium text-red-600" role="alert">{rejectionError}</p>}
          </div>
          <DialogFooter className="m-0 flex-row items-center justify-end gap-3 border-[#e4ebe6] bg-[#f8faf8] px-6 py-4">
            <Button type="button" variant="outline" onClick={closeRejectDialog} disabled={Boolean(actionRequestId)} className="h-10 cursor-pointer rounded-xl border-[#cedbd3] px-4 text-[#29463f] hover:bg-[#edf3ee]">Cancel</Button>
            <Button type="button" onClick={handleReject} disabled={Boolean(actionRequestId)} className="h-10 cursor-pointer gap-2 rounded-xl bg-red-600 px-4 font-semibold text-white hover:bg-red-700">
              {actionRequestId && <RefreshCw className="size-4 animate-spin" />}
              {actionRequestId ? "Rejecting..." : "Reject request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function FilterSelect({ children, className, onChange, value }: { children: React.ReactNode; className?: string; onChange: (value: string) => void; value: string }) {
  return (
    <div className={cn("relative w-full", className)}>
      <select className="h-10 w-full cursor-pointer appearance-none rounded-xl border border-[#cedbd3] bg-[#f5f7f3]/50 py-1.5 pr-9 pl-3 text-sm text-[#183630] outline-none transition-colors focus:border-ring focus:ring-3 focus:ring-ring/50 focus:bg-white" value={value} onChange={(event) => onChange(event.target.value)}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-3 right-3 size-4 text-[#788b83]" />
    </div>
  )
}

function SortableHead({ label, column, icon, onSort, className }: { label: string; column: SortColumn; icon: React.ReactNode; onSort: (column: SortColumn) => void; className?: string }) {
  return <TableHead onClick={() => onSort(column)} className={cn("cursor-pointer font-semibold text-brand-ink transition-colors hover:bg-[#f5f7f3]/70", className)}><div className="flex items-center gap-1.5">{label}{icon}</div></TableHead>
}

type RequestActionProps = {
  request: JoinRequest
  actionRequestId: string | null
  onApprove: (request: JoinRequest) => void
  onReject: (request: JoinRequest) => void
}

function RequestRow({ request, actionRequestId, onApprove, onReject }: RequestActionProps) {
  return (
    <TableRow className="transition-colors hover:bg-[#f5f7f3]/35">
      <TableCell className="py-3.5"><Applicant request={request} /></TableCell>
      <TableCell><span className="font-medium text-[#183630]">{request.groupName || "—"}</span></TableCell>
      <TableCell><KycBadge status={request.kycStatus} /></TableCell>
      <TableCell className="text-[#60736c]">{formatDate(request.requestedAt)}</TableCell>
      <TableCell><StatusBadge status={request.joinRequestStatus} /></TableCell>
      <TableCell><RequestActions request={request} actionRequestId={actionRequestId} onApprove={onApprove} onReject={onReject} /></TableCell>
    </TableRow>
  )
}

function RequestActions({ request, actionRequestId, onApprove, onReject }: RequestActionProps) {
  if (request.joinRequestStatus !== JoinRequestStatus.Pending) return <span className="text-xs text-[#788b83]">No actions available</span>

  const isProcessing = actionRequestId === request.id
  const isKycCompleted = hasCompletedKyc(request.kycStatus)
  const isAnotherRequestProcessing = Boolean(actionRequestId) && !isProcessing

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        size="sm"
        onClick={() => onApprove(request)}
        disabled={isProcessing || isAnotherRequestProcessing || !isKycCompleted}
        title={isKycCompleted ? "Approve request" : "KYC must be completed before this request can be approved"}
        className="h-8 cursor-pointer rounded-lg bg-[#078a76] px-2.5 text-xs font-semibold text-white hover:bg-[#056c5c]"
      >
        {isProcessing ? <RefreshCw className="size-3.5 animate-spin" /> : <CheckCircle2 className="size-3.5" />}
        Approve
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => onReject(request)}
        disabled={Boolean(actionRequestId)}
        className="h-8 cursor-pointer rounded-lg border-red-200 px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 hover:text-red-800"
      >
        <XCircle className="size-3.5" />
        Reject
      </Button>
    </div>
  )
}

function Applicant({ request }: { request: JoinRequest }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#e2f1df] text-xs font-bold text-[#056c5c]">{getInitials(request.fullName || "U")}</span>
      <div className="min-w-0">
        <p className="truncate font-semibold text-[#183630]" title={request.fullName}>{request.fullName || "Unnamed applicant"}</p>
        <div className="mt-0.5 flex max-w-52 items-center gap-2 text-xs text-[#788b83]">
          <span className="flex min-w-0 items-center gap-1" title={request.email}><Mail className="size-3 shrink-0" /><span className="truncate">{request.email || "—"}</span></span>
          {request.phoneNumber && <span className="flex shrink-0 items-center gap-1"><Phone className="size-3" />{request.phoneNumber}</span>}
        </div>
      </div>
    </div>
  )
}

function RequestCard({ request, actionRequestId, onApprove, onReject }: RequestActionProps) {
  return (
    <article className="space-y-3 rounded-xl border border-[#cedbd3] bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3"><Applicant request={request} /><StatusBadge status={request.joinRequestStatus} /></div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-3 border-y border-[#d9e2dc] py-3 text-xs">
        <MobileDetail label="Group" value={request.groupName || "—"} />
        <MobileDetail label="Requested" value={formatDate(request.requestedAt)} />
        <div><p className="text-[#788b83]">KYC status</p><div className="mt-1"><KycBadge status={request.kycStatus} /></div></div>
        <MobileDetail label="Account" value={request.isUserActive ? "Active" : "Inactive"} />
      </div>
      {request.rejectionReason && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">Reason: {request.rejectionReason}</p>}
      <RequestActions request={request} actionRequestId={actionRequestId} onApprove={onApprove} onReject={onReject} />
    </article>
  )
}

function MobileDetail({ label, value }: { label: string; value: string }) {
  return <div><p className="text-[#788b83]">{label}</p><p className="mt-0.5 truncate font-semibold text-[#183630]" title={value}>{value}</p></div>
}

function LoadingState({ pageSize }: { pageSize: number }) {
  return <div className="space-y-4"><div className="hidden overflow-hidden rounded-xl border border-brand bg-white shadow-sm lg:block"><Table><TableHeader className="bg-[#f5f7f3]/50"><TableRow>{Array.from({ length: 6 }, (_, index) => <TableHead key={index}><Skeleton className="h-4 w-20" /></TableHead>)}</TableRow></TableHeader><TableBody>{Array.from({ length: pageSize }, (_, index) => <TableRow key={index}>{Array.from({ length: 6 }, (_, cellIndex) => <TableCell key={cellIndex}><Skeleton className="h-5 w-24" /></TableCell>)}</TableRow>)}</TableBody></Table></div><div className="grid grid-cols-1 gap-4 lg:hidden">{Array.from({ length: 3 }, (_, index) => <div key={index} className="space-y-3 rounded-xl border border-[#cedbd3] bg-white p-4 shadow-sm"><Skeleton className="h-5 w-36" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-3/4" /></div>)}</div></div>
}

function FailureState({ error, onRetry }: { error: string; onRetry: () => void }) {
  return <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/50 p-8 text-center text-red-800"><AlertTriangle className="mb-3 size-10 text-red-600" /><h2 className="text-lg font-bold">Failed to load join requests</h2><p className="mt-1 max-w-md text-sm text-red-700/80">{error}</p><Button onClick={onRetry} variant="outline" className="mt-4 rounded-xl border-red-200 bg-white text-red-800 hover:bg-red-50"><RefreshCw className="size-4" />Try again</Button></div>
}

function EmptyState({ hasFilters, onReset }: { hasFilters: boolean; onReset: () => void }) {
  return <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#cedbd3] bg-white p-12 text-center shadow-sm"><div className="mb-4 flex size-14 items-center justify-center rounded-full bg-[#f5f7f3] text-[#078a76]"><Users className="size-7" /></div><h2 className="text-lg font-bold text-brand-ink">No join requests found</h2><p className="mt-1 max-w-sm text-sm text-[#60736c]">{hasFilters ? "No join requests match the current search or filters." : "There are no requests to join your groups yet."}</p>{hasFilters && <Button variant="outline" onClick={onReset} className="mt-6 rounded-xl border-[#cedbd3] text-[#078a76] hover:bg-[#e2f1df]"><RotateCcw className="size-4" />Reset filters</Button>}</div>
}

export default JoinRequestsPage

import { useCallback, useEffect, useState, type ReactNode } from "react"
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Eye,
  FileCheck,
  RefreshCw,
  RotateCcw,
  Search,
  X,
  XCircle,
} from "lucide-react"

import { KycImage } from "@/components/KycImage"
import { KycStatusBadge } from "@/components/KycStatusBadge"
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { KycStatus } from "@/enums/enum"
import { useDebounce } from "@/hooks/useDebouce"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatDate, getInitials } from "@/lib/utils"
import { kycService, type KycRequest } from "@/services/kycService"

const PAGE_SIZE = 10
const MAX_REASON_LENGTH = 500

/** Admin page: view the submitted KYC images and approve or reject them. */
const KycRequestsPage = () => {
  const [search, setSearch] = useState("")
  const debouncedSearch = useDebounce(search, 300)
  // Opens on the requests that need an answer.
  const [status, setStatus] = useState<number | undefined>(KycStatus.Pending)
  const [pageNumber, setPageNumber] = useState(1)
  const [requests, setRequests] = useState<KycRequest[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [selected, setSelected] = useState<KycRequest | null>(null)

  const fetchRequests = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await kycService.getAllKyc({
        search: debouncedSearch || undefined,
        status,
        pageNumber,
        pageSize: PAGE_SIZE,
      })

      if (!response.isSuccess || !response.data) {
        setError(response.error || "Failed to load KYC requests.")
        return
      }

      const lastPage = Math.max(response.data.totalPages, 1)
      if (pageNumber > lastPage) {
        // The last request on this page was just reviewed.
        setPageNumber(lastPage)
        return
      }

      setRequests(response.data.data)
      setTotalCount(response.data.totalCount)
      setTotalPages(lastPage)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Failed to load KYC requests."))
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, pageNumber, status])

  useEffect(() => {
    fetchRequests()
  }, [fetchRequests])

  const hasFilters = Boolean(search) || status !== KycStatus.Pending

  const resetFilters = () => {
    setSearch("")
    setStatus(KycStatus.Pending)
    setPageNumber(1)
  }

  const openRequest = (request: KycRequest) => {
    setNotice(null)
    setSelected(request)
  }

  const handleReviewed = (message: string) => {
    setSelected(null)
    setNotice(message)
    fetchRequests()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-page-title font-bold tracking-tight text-brand-ink">KYC Requests</h1>
          <p className="mt-1 text-sm text-[#60736c]">Check each member's ID image, then approve or reject it.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start rounded-xl border border-[#c3e4ba]/40 bg-[#e2f1df]/60 px-3 py-2 text-xs font-semibold text-[#056c5c] sm:self-center">
          <FileCheck className="size-3.5" />
          {totalCount} {totalCount === 1 ? "request" : "requests"}
        </span>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-brand bg-white p-4 shadow-sm md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-3 left-3 size-4 text-[#788b83]" />
          <Input
            type="text"
            aria-label="Search KYC requests"
            placeholder="Search by name, email, or phone number..."
            className="h-10 w-full rounded-xl border-[#cedbd3] bg-[#f5f7f3]/50 pr-9 pl-9 text-[#183630] placeholder:text-[#788b83] focus:bg-white"
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPageNumber(1) }}
          />
          {search && (
            <button type="button" onClick={() => { setSearch(""); setPageNumber(1) }} className="absolute top-3 right-3 cursor-pointer text-[#788b83] transition-colors hover:text-[#183630]" aria-label="Clear search">
              <X className="size-4" />
            </button>
          )}
        </div>

        <div className="relative w-full md:w-44">
          <select
            aria-label="Filter by status"
            className="h-10 w-full cursor-pointer appearance-none rounded-xl border border-[#cedbd3] bg-[#f5f7f3]/50 py-1.5 pr-9 pl-3 text-sm text-[#183630] transition-colors outline-none focus:border-ring focus:bg-white focus:ring-3 focus:ring-ring/50"
            value={status ?? ""}
            onChange={(event) => { setStatus(event.target.value ? Number(event.target.value) : undefined); setPageNumber(1) }}
          >
            <option value="">All statuses</option>
            <option value={KycStatus.Pending}>Pending</option>
            <option value={KycStatus.Completed}>Approved</option>
            <option value={KycStatus.Rejected}>Rejected</option>
          </select>
          <ChevronDown className="pointer-events-none absolute top-3 right-3 size-4 text-[#788b83]" />
        </div>

        {hasFilters && (
          <Button variant="ghost" onClick={resetFilters} className="h-10 cursor-pointer rounded-xl px-3 text-[#078a76] hover:bg-[#e2f1df] hover:text-[#056c5c]">
            <RotateCcw className="size-4" />
            Reset
          </Button>
        )}
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-[#c3e4ba] bg-[#e2f1df]/70 px-4 py-3 text-sm font-medium text-[#056c5c]" role="status">
          <CheckCircle2 className="size-4" />
          {notice}
        </div>
      )}

      {error ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/50 p-8 text-center text-red-800" role="alert">
          <AlertTriangle className="mb-3 size-10 text-red-600" />
          <h2 className="text-lg font-bold">Failed to load KYC requests</h2>
          <p className="mt-1 max-w-md text-sm text-red-700/80">{error}</p>
          <Button onClick={fetchRequests} variant="outline" className="mt-4 rounded-xl border-red-200 bg-white text-red-800 hover:bg-red-50"><RefreshCw className="size-4" />Try again</Button>
        </div>
      ) : loading ? (
        <div className="space-y-4 rounded-xl border border-brand bg-white p-5 shadow-sm">
          {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-10 w-full" />)}
        </div>
      ) : requests.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#cedbd3] bg-white p-12 text-center shadow-sm">
          <span className="mb-4 flex size-14 items-center justify-center rounded-full bg-[#f5f7f3] text-[#078a76]"><FileCheck className="size-7" /></span>
          <h2 className="text-lg font-bold text-brand-ink">No KYC requests found</h2>
          <p className="mt-1 max-w-sm text-sm text-[#60736c]">{hasFilters ? "Nothing matches the current search or filter." : "There is nothing waiting for review."}</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-brand bg-white shadow-sm">
          <Table>
            <TableHeader className="bg-[#f5f7f3]/50">
              <TableRow>
                <TableHead className="font-semibold text-brand-ink">Member</TableHead>
                <TableHead className="hidden font-semibold text-brand-ink md:table-cell">Phone</TableHead>
                <TableHead className="hidden font-semibold text-brand-ink sm:table-cell">Submitted</TableHead>
                <TableHead className="font-semibold text-brand-ink">Status</TableHead>
                <TableHead className="w-[110px] font-semibold text-brand-ink">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-[#d9e2dc]">
              {requests.map((request) => (
                <TableRow key={request.id} className="transition-colors hover:bg-[#f5f7f3]/35">
                  <TableCell className="py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="hidden size-9 shrink-0 items-center justify-center rounded-full bg-[#e2f1df] text-xs font-bold text-[#056c5c] sm:flex">{getInitials(request.fullName || "U")}</span>
                      <div className="min-w-0">
                        <p className="max-w-36 truncate font-semibold text-[#183630] sm:max-w-56" title={request.fullName}>{request.fullName}</p>
                        <p className="max-w-36 truncate text-xs text-[#788b83] sm:max-w-56" title={request.email}>{request.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-[#60736c] md:table-cell">{request.phoneNumber || "-"}</TableCell>
                  <TableCell className="hidden text-[#60736c] sm:table-cell">{formatDate(request.submittedAt)}</TableCell>
                  <TableCell><KycStatusBadge status={request.kycStatus} /></TableCell>
                  <TableCell>
                    <Button type="button" size="sm" variant="outline" onClick={() => openRequest(request)} className="h-8 cursor-pointer rounded-lg border-[#cedbd3] px-2.5 text-xs font-semibold text-[#078a76] hover:bg-[#e2f1df] hover:text-[#056c5c]">
                      <Eye className="size-3.5" />
                      {request.kycStatus === KycStatus.Pending ? "Review" : "View"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-4 border-t border-[#d9e2dc] px-4 py-3 text-sm text-[#60736c]">
              <span>Page <span className="font-semibold text-brand-ink">{pageNumber}</span> of <span className="font-semibold text-brand-ink">{totalPages}</span></span>
              <div className="flex gap-2">
                <Button type="button" size="sm" variant="outline" disabled={pageNumber === 1} onClick={() => setPageNumber((current) => current - 1)} className="cursor-pointer rounded-lg border-[#cedbd3]">Previous</Button>
                <Button type="button" size="sm" variant="outline" disabled={pageNumber === totalPages} onClick={() => setPageNumber((current) => current + 1)} className="cursor-pointer rounded-lg border-[#cedbd3]">Next</Button>
              </div>
            </div>
          )}
        </div>
      )}

      {selected && <ReviewDialog key={selected.id} request={selected} onClose={() => setSelected(null)} onReviewed={handleReviewed} />}
    </div>
  )
}

type ReviewDialogProps = {
  request: KycRequest
  onClose: () => void
  onReviewed: (message: string) => void
}

function ReviewDialog({ request, onClose, onReviewed }: ReviewDialogProps) {
  const [imageLoaded, setImageLoaded] = useState(false)
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState("")
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isPending = request.kycStatus === KycStatus.Pending

  const submit = async (action: "approve" | "reject") => {
    const trimmedReason = reason.trim()
    if (action === "reject" && !trimmedReason) {
      setError("A rejection reason is required.")
      return
    }

    const fallback = `Unable to ${action} this KYC. Please try again.`

    try {
      setProcessing(true)
      setError(null)
      const response = action === "approve"
        ? await kycService.approveKyc(request.id)
        : await kycService.rejectKyc(request.id, trimmedReason)

      if (!response.isSuccess) {
        setError(response.error || fallback)
        return
      }

      onReviewed(`${request.fullName}'s KYC has been ${action === "approve" ? "approved" : "rejected"}.`)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, fallback))
    } finally {
      setProcessing(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !processing) onClose() }}>
      <DialogContent showCloseButton={!processing} className="max-h-[92vh] gap-0 overflow-y-auto p-0 sm:max-w-xl">
        <DialogHeader className="border-b border-[#e4ebe6] px-6 pt-6 pb-5">
          <DialogTitle className="text-lg font-bold text-[#183630]">{request.fullName}</DialogTitle>
          <DialogDescription className="text-[#60736c]">Compare the image with these details.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 px-6 py-5">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <Detail label="Email">{request.email}</Detail>
            <Detail label="Phone">{request.phoneNumber || "-"}</Detail>
            <Detail label="Submitted">{formatDate(request.submittedAt)}</Detail>
            <Detail label="Status"><KycStatusBadge status={request.kycStatus} /></Detail>
          </dl>

          <KycImage documentId={request.id} alt={`KYC image submitted by ${request.fullName}`} onLoadedChange={setImageLoaded} />

          {request.rejectionReason && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm break-words text-red-700">Reason: {request.rejectionReason}</p>}

          {rejecting && (
            <div className="space-y-2">
              <label htmlFor="kyc-rejection-reason" className="text-sm font-semibold text-[#29463f]">Why are you rejecting it?</label>
              <Textarea
                id="kyc-rejection-reason"
                autoFocus
                value={reason}
                maxLength={MAX_REASON_LENGTH}
                onChange={(event) => setReason(event.target.value)}
                placeholder="For example: the photo is blurry, please upload a clear one."
                disabled={processing}
              />
              <p className="text-xs text-[#788b83]">The member will see this and can upload a new image.</p>
            </div>
          )}

          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700" role="alert">{error}</p>}
        </div>

        {isPending && (
          <DialogFooter className="m-0 flex-row items-center justify-end gap-3 border-[#e4ebe6] bg-[#f8faf8] px-6 py-4">
            {rejecting ? (
              <>
                <Button type="button" variant="outline" disabled={processing} onClick={() => { setRejecting(false); setError(null) }} className="h-10 cursor-pointer rounded-xl border-[#cedbd3] px-4 text-[#29463f] hover:bg-[#edf3ee]">Back</Button>
                <Button type="button" disabled={processing} onClick={() => submit("reject")} className="h-10 cursor-pointer rounded-xl bg-red-600 px-4 font-semibold text-white hover:bg-red-700">
                  {processing && <RefreshCw className="size-4 animate-spin" />}
                  {processing ? "Rejecting..." : "Confirm rejection"}
                </Button>
              </>
            ) : (
              <>
                <Button type="button" variant="outline" disabled={processing} onClick={() => { setRejecting(true); setError(null) }} className="h-10 cursor-pointer rounded-xl border-red-200 px-4 font-semibold text-red-700 hover:bg-red-50 hover:text-red-800">
                  <XCircle className="size-4" />
                  Reject
                </Button>
                <Button type="button" disabled={processing || !imageLoaded} title={imageLoaded ? undefined : "The image must load before you can approve it"} onClick={() => submit("approve")} className="h-10 cursor-pointer rounded-xl bg-[#078a76] px-4 font-semibold text-white hover:bg-[#056c5c]">
                  {processing ? <RefreshCw className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                  {processing ? "Approving..." : "Approve"}
                </Button>
              </>
            )}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-[#788b83]">{label}</dt>
      <dd className="mt-0.5 font-medium break-words text-[#183630]">{children}</dd>
    </div>
  )
}

export default KycRequestsPage

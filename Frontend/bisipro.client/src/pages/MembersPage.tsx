import { useCallback, useEffect, useMemo, useState } from "react"
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  Mail,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  Users,
  X,
} from "lucide-react"
import { userService, type User, type UserFilterParams } from "@/services/userService"
import { cn, formatDate, getInitials } from "@/lib/utils"
import { useDebounce } from "@/hooks/useDebouce"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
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

type SortColumn = "name" | "email" | "phoneNumber" | "dateOfBirth" | "groups" | "isActive"

const displayName = (user: User) =>
  [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || "Unnamed member"

const groupNames = (user: User) =>
  user.groups
    .map((group) => group.groupName)
    .filter(Boolean)

const getPageNumbers = (currentPage: number, totalPages: number) => {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1) as Array<number | "ellipsis">
  }

  const pages: Array<number | "ellipsis"> = [1]
  const left = Math.max(2, currentPage - 1)
  const right = Math.min(totalPages - 1, currentPage + 1)

  if (left > 2) pages.push("ellipsis")
  for (let page = left; page <= right; page += 1) pages.push(page)
  if (right < totalPages - 1) pages.push("ellipsis")
  pages.push(totalPages)

  return pages
}

const MemberStatus = ({ isActive }: { isActive: boolean }) => (
  <span
    className={cn(
      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
      isActive
        ? "border-[#c3e4ba]/50 bg-[#e2f1df] text-[#056c5c]"
        : "border-gray-200 bg-gray-100 text-gray-500"
    )}
  >
    <span className={cn("size-1.5 rounded-full", isActive ? "bg-[#078a76]" : "bg-gray-400")} />
    {isActive ? "Active" : "Inactive"}
  </span>
)

type MembersPageProps = {
  role: NonNullable<UserFilterParams["role"]>
}

const MembersPage = ({ role }: MembersPageProps) => {
  const isAgentsPage = role === "Agent"
  const directoryLabel = isAgentsPage ? "Agents" : "Members"
  const directoryLabelLower = directoryLabel.toLowerCase()
  const personLabel = isAgentsPage ? "agent" : "member"
  const [search, setSearch] = useState("")
  const debouncedSearch = useDebounce(search, 300)
  const [isActive, setIsActive] = useState<boolean | undefined>()
  const [pageNumber, setPageNumber] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [sortBy, setSortBy] = useState<SortColumn>("name")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc")
  const [members, setMembers] = useState<User[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchMembers = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await userService.getAllUsers({
        pageNumber,
        pageSize,
        search: debouncedSearch || undefined,
        isActive,
        role,
      })

      if (!response?.isSuccess || !response.data || !Array.isArray(response.data.data)) {
        setMembers([])
        setTotalCount(0)
        setTotalPages(1)
        setError(response?.error || `Failed to load ${directoryLabelLower}.`)
        return
      }

      setMembers(response.data.data)
      setTotalCount(response.data.totalCount)
      setTotalPages(Math.max(response.data.totalPages, 1))
    } catch (requestError: unknown) {
      console.error(`Error fetching ${directoryLabelLower}:`, requestError)
      setError(requestError instanceof Error ? requestError.message : `An unexpected error occurred while loading ${directoryLabelLower}.`)
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, directoryLabelLower, isActive, pageNumber, pageSize, role])

  useEffect(() => {
    fetchMembers()
  }, [fetchMembers])

  const sortedMembers = useMemo(() => {
    const rows = [...members]
    rows.sort((left, right) => {
      let result = 0

      switch (sortBy) {
        case "email":
          result = left.email.localeCompare(right.email)
          break
        case "phoneNumber":
          result = (left.phoneNumber || "").localeCompare(right.phoneNumber || "")
          break
        case "dateOfBirth":
          result = (left.dateOfBirth || "").localeCompare(right.dateOfBirth || "")
          break
        case "groups":
          result = groupNames(left).join(", ").localeCompare(groupNames(right).join(", "))
          break
        case "isActive":
          result = Number(left.isActive) - Number(right.isActive)
          break
        default:
          result = displayName(left).localeCompare(displayName(right))
      }

      return sortOrder === "asc" ? result : -result
    })
    return rows
  }, [members, sortBy, sortOrder])

  const hasFilters = Boolean(search) || isActive !== undefined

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
    setIsActive(undefined)
    setPageNumber(1)
  }

  const renderSortIcon = (column: SortColumn) => {
    if (sortBy !== column) return <ArrowUpDown className="size-3.5 text-[#94a39d] opacity-50" />
    return sortOrder === "asc" ? (
      <ArrowUp className="size-3.5 text-[#078a76]" />
    ) : (
      <ArrowDown className="size-3.5 text-[#078a76]" />
    )
  }

  const paginationPages = getPageNumbers(pageNumber, totalPages)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-page-title font-bold tracking-tight text-brand-ink">{directoryLabel}</h1>
          <p className="mt-1 text-sm text-[#60736c]">
            View {personLabel} profiles, contact details, group memberships, and account status.
          </p>
        </div>
        <div className="rounded-xl border border-[#c3e4ba] bg-[#e2f1df]/60 px-4 py-2.5 text-sm text-[#056c5c]">
          <span className="font-bold text-[#183630]">{totalCount}</span> total {directoryLabelLower}
        </div>
      </div>

      <div className="rounded-xl border border-brand bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-3 left-3 size-4 text-[#788b83]" />
            <Input
              type="search"
              placeholder={`Search ${directoryLabelLower} by name, email, or phone number...`}
              className="h-10 w-full rounded-xl border-[#cedbd3] bg-[#f5f7f3]/50 pl-9 text-[#183630] placeholder:text-[#788b83] focus:bg-white"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPageNumber(1)
              }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute top-3 right-3 text-[#788b83] transition-colors hover:text-[#183630]"
                aria-label={`Clear ${personLabel} search`}
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          <div className="relative w-full md:w-44">
            <select
              className="h-10 w-full cursor-pointer appearance-none rounded-xl border border-[#cedbd3] bg-[#f5f7f3]/50 py-1.5 pr-9 pl-3 text-sm text-[#183630] outline-none transition-colors focus:border-ring focus:ring-3 focus:ring-ring/50 focus:bg-white"
              value={isActive === undefined ? "" : String(isActive)}
              onChange={(event) => {
                const value = event.target.value
                setIsActive(value === "" ? undefined : value === "true")
                setPageNumber(1)
              }}
            >
              <option value="">All statuses</option>
              <option value="true">Active {directoryLabelLower}</option>
              <option value="false">Inactive {directoryLabelLower}</option>
            </select>
            <ChevronDown className="pointer-events-none absolute top-3 right-3 size-4 text-[#788b83]" />
          </div>

          {hasFilters && (
            <Button
              variant="ghost"
              onClick={resetFilters}
              className="h-10 rounded-xl px-3 text-[#078a76] hover:bg-[#e2f1df] hover:text-[#056c5c]"
            >
              <RotateCcw className="size-4" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {error ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/50 p-8 text-center text-red-800">
          <AlertTriangle className="mb-3 size-10 text-red-600" />
          <h2 className="text-lg font-bold">Failed to load {directoryLabelLower}</h2>
          <p className="mt-1 max-w-md text-sm text-red-700/80">{error}</p>
          <Button
            onClick={fetchMembers}
            variant="outline"
            className="mt-4 flex rounded-xl border-red-200 bg-white text-red-800 hover:bg-red-50"
          >
            <RefreshCw className="size-4" />
            Try again
          </Button>
        </div>
      ) : loading ? (
        <div className="space-y-4">
          <div className="hidden overflow-hidden rounded-xl border border-brand bg-white shadow-sm md:block">
            <Table>
              <TableHeader className="bg-[#f5f7f3]/50">
                <TableRow>
                  {["Member", "Email", "Phone", "Date of birth", "Groups", "Status"].map((label) => (
                    <TableHead key={label}><Skeleton className="h-4 w-20" /></TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {Array.from({ length: pageSize }, (_, index) => (
                  <TableRow key={index}>
                    {Array.from({ length: 6 }, (_, cellIndex) => (
                      <TableCell key={cellIndex}><Skeleton className="h-5 w-24" /></TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="grid grid-cols-1 gap-4 md:hidden">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="space-y-3 rounded-xl border border-[#cedbd3] bg-white p-4 shadow-sm">
                <Skeleton className="h-5 w-36" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            ))}
          </div>
        </div>
      ) : members.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#cedbd3] bg-white p-12 text-center shadow-sm">
          <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-[#f5f7f3] text-[#078a76]">
            <Users className="size-7" />
          </div>
          <h2 className="text-lg font-bold text-brand-ink">No {directoryLabelLower} found</h2>
          <p className="mt-1 max-w-sm text-sm text-[#60736c]">
            {hasFilters
              ? `No ${directoryLabelLower} match the current search or status filter.`
              : `There are no ${personLabel} accounts to display yet.`}
          </p>
          {hasFilters && (
            <Button variant="outline" onClick={resetFilters} className="mt-6 rounded-xl border-[#cedbd3] text-[#078a76] hover:bg-[#e2f1df]">
              <RotateCcw className="size-4" />
              Reset filters
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="hidden overflow-hidden rounded-xl border border-brand bg-white shadow-sm md:block">
            <Table>
              <TableHeader className="bg-[#f5f7f3]/50">
                <TableRow>
                  <SortableHead label={isAgentsPage ? "Agent" : "Member"} column="name" onSort={handleSort} icon={renderSortIcon("name")} className="w-[220px]" />
                  <SortableHead label="Email" column="email" onSort={handleSort} icon={renderSortIcon("email")} />
                  <SortableHead label="Phone" column="phoneNumber" onSort={handleSort} icon={renderSortIcon("phoneNumber")} />
                  <SortableHead label="Date of birth" column="dateOfBirth" onSort={handleSort} icon={renderSortIcon("dateOfBirth")} />
                  <SortableHead label="Groups" column="groups" onSort={handleSort} icon={renderSortIcon("groups")} />
                  <SortableHead label="Status" column="isActive" onSort={handleSort} icon={renderSortIcon("isActive")} className="w-[120px] text-center" />
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-[#d9e2dc]">
                {sortedMembers.map((member) => (
                  <TableRow key={member.id} className="transition-colors hover:bg-[#f5f7f3]/35">
                    <TableCell className="py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#e2f1df] text-xs font-bold text-[#056c5c]">
                          {getInitials(displayName(member))}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#183630]" title={displayName(member)}>{displayName(member)}</p>
                          <p className="font-mono text-xs text-[#788b83]">ID · {member.id.slice(0, 8)}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell><MemberContact icon={<Mail className="size-3.5" />} value={member.email} /></TableCell>
                    <TableCell><MemberContact icon={<Phone className="size-3.5" />} value={member.phoneNumber || "—"} /></TableCell>
                    <TableCell className="text-[#60736c]">{formatDate(member.dateOfBirth)}</TableCell>
                    <TableCell><GroupBadges groups={groupNames(member)} /></TableCell>
                    <TableCell className="text-center"><MemberStatus isActive={member.isActive} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="grid grid-cols-1 gap-4 md:hidden">
            {sortedMembers.map((member) => (
              <article key={member.id} className="space-y-3 rounded-xl border border-[#cedbd3] bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#e2f1df] text-xs font-bold text-[#056c5c]">
                      {getInitials(displayName(member))}
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate font-bold text-[#183630]">{displayName(member)}</h2>
                      <p className="truncate text-xs text-[#788b83]">{member.email}</p>
                    </div>
                  </div>
                  <MemberStatus isActive={member.isActive} />
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-3 border-y border-[#d9e2dc] py-3 text-xs">
                  <MobileDetail label="Phone" value={member.phoneNumber || "—"} />
                  <MobileDetail label="Date of birth" value={formatDate(member.dateOfBirth)} />
                </div>
                <div>
                  <p className="mb-1.5 text-xs text-[#788b83]">Groups</p>
                  <GroupBadges groups={groupNames(member)} />
                </div>
              </article>
            ))}
          </div>

          <div className="flex flex-col gap-4 rounded-xl border border-brand bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#60736c] sm:text-sm">
              <span>
                Showing <span className="font-semibold text-brand-ink">{(pageNumber - 1) * pageSize + 1}</span> to{" "}
                <span className="font-semibold text-brand-ink">{Math.min(pageNumber * pageSize, totalCount)}</span> of{" "}
                <span className="font-semibold text-brand-ink">{totalCount}</span> {directoryLabelLower}
              </span>
              <label className="flex items-center gap-2">
                Rows per page:
                <span className="relative">
                  <select
                    className="h-8 cursor-pointer appearance-none rounded-lg border border-[#cedbd3] bg-[#f5f7f3]/50 py-0.5 pr-6 pl-2 text-xs text-[#183630] outline-none"
                    value={pageSize}
                    onChange={(event) => {
                      setPageSize(Number(event.target.value))
                      setPageNumber(1)
                    }}
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute top-2 right-1.5 size-3.5 text-[#788b83]" />
                </span>
              </label>
            </div>

            <Pagination className="mx-0 w-auto">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(event) => {
                      event.preventDefault()
                      setPageNumber((current) => Math.max(1, current - 1))
                    }}
                    className={cn("h-8 cursor-pointer rounded-lg px-2 text-xs", pageNumber === 1 && "pointer-events-none opacity-40")}
                  />
                </PaginationItem>
                {paginationPages.map((page, index) => (
                  <PaginationItem key={`${page}-${index}`}>
                    {page === "ellipsis" ? (
                      <PaginationEllipsis />
                    ) : (
                      <PaginationLink
                        href="#"
                        isActive={page === pageNumber}
                        onClick={(event) => {
                          event.preventDefault()
                          setPageNumber(page)
                        }}
                        className="h-8 min-w-8 cursor-pointer rounded-lg text-xs"
                      >
                        {page}
                      </PaginationLink>
                    )}
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(event) => {
                      event.preventDefault()
                      setPageNumber((current) => Math.min(totalPages, current + 1))
                    }}
                    className={cn("h-8 cursor-pointer rounded-lg px-2 text-xs", pageNumber === totalPages && "pointer-events-none opacity-40")}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </div>
      )}
    </div>
  )
}

function SortableHead({
  label,
  column,
  onSort,
  icon,
  className,
}: {
  label: string
  column: SortColumn
  onSort: (column: SortColumn) => void
  icon: React.ReactNode
  className?: string
}) {
  return (
    <TableHead
      onClick={() => onSort(column)}
      className={cn("cursor-pointer font-semibold text-brand-ink transition-colors hover:bg-[#f5f7f3]/70", className)}
    >
      <div className="flex items-center gap-1.5">
        {label}
        {icon}
      </div>
    </TableHead>
  )
}

function MemberContact({ icon, value }: { icon: React.ReactNode; value: string }) {
  return (
    <span className="flex max-w-48 items-center gap-1.5 text-[#60736c]" title={value}>
      {icon}
      <span className="truncate">{value}</span>
    </span>
  )
}

function GroupBadges({ groups }: { groups: string[] }) {
  if (groups.length === 0) return <span className="text-sm text-[#788b83]">No groups</span>

  return (
    <div className="flex max-w-52 flex-wrap gap-1.5">
      {groups.slice(0, 2).map((group) => (
        <span key={group} className="max-w-32 truncate rounded-full border border-[#c3e4ba]/50 bg-[#e2f1df]/60 px-2 py-0.5 text-xs font-medium text-[#056c5c]" title={group}>
          {group}
        </span>
      ))}
      {groups.length > 2 && <span className="rounded-full bg-[#f5f7f3] px-2 py-0.5 text-xs font-medium text-[#60736c]">+{groups.length - 2}</span>}
    </div>
  )
}

function MobileDetail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[#788b83]">{label}</p>
      <p className="mt-0.5 truncate font-semibold text-[#183630]">{value}</p>
    </div>
  )
}

export default MembersPage

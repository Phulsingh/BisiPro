import { AuctionStatus } from "@/enums/enum"
import { cn } from "@/lib/utils"

const STATUS_STYLES: Record<AuctionStatus, { label: string; className: string }> = {
  [AuctionStatus.Scheduled]: { label: "Scheduled", className: "border-border bg-canvas text-ink-muted" },
  [AuctionStatus.Live]: { label: "Live now", className: "border-red-200 bg-red-50 text-red-700" },
  [AuctionStatus.Paused]: { label: "Paused", className: "border-amber-200 bg-amber-50 text-amber-700" },
  [AuctionStatus.Sold]: { label: "Finished", className: "border-leaf bg-tint text-teal-strong" },
  [AuctionStatus.Cancelled]: { label: "Cancelled", className: "border-border bg-canvas text-ink-muted" },
}

export function AuctionStatusBadge({ status, isToday }: { status: AuctionStatus; isToday: boolean }) {
  const { label, className } = STATUS_STYLES[status]
  const isDueToday = isToday && status === AuctionStatus.Scheduled

  return (
    <span className={cn("shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold", isDueToday ? "border-leaf bg-tint text-teal-strong" : className)}>
      {isDueToday ? "Today" : label}
    </span>
  )
}

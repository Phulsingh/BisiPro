import { CheckCircle2, CircleDashed, Clock3, XCircle, type LucideIcon } from "lucide-react"

import { KycStatus } from "@/enums/enum"
import { cn } from "@/lib/utils"

const KYC_STATUS_DETAILS: Record<number, { label: string; className: string; icon: LucideIcon }> = {
  [KycStatus.NotStarted]: { label: "Not started", className: "border-gray-200 bg-gray-100 text-gray-600", icon: CircleDashed },
  [KycStatus.Pending]: { label: "Pending", className: "border-amber-200 bg-amber-50 text-amber-700", icon: Clock3 },
  [KycStatus.Completed]: { label: "Approved", className: "border-[#c3e4ba]/50 bg-[#e2f1df] text-[#056c5c]", icon: CheckCircle2 },
  [KycStatus.Rejected]: { label: "Rejected", className: "border-red-200 bg-red-50 text-red-700", icon: XCircle },
}

export function KycStatusBadge({ status }: { status: number }) {
  const details = KYC_STATUS_DETAILS[status] ?? KYC_STATUS_DETAILS[KycStatus.NotStarted]
  const Icon = details.icon

  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold", details.className)}>
      <Icon className="size-3.5" />
      {details.label}
    </span>
  )
}

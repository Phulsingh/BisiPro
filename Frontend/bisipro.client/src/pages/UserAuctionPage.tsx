import { type FormEvent, useState } from "react"
import { CircleAlert, CircleCheck, Gavel, Info } from "lucide-react"

import {
  AuctionAmounts,
  AuctionHeader,
  AuctionPlaceholder,
  AuctionStage,
  BoliAmountInput,
  BoliHistory,
  QuickRaises,
} from "@/components/LiveAuction"
import { Button } from "@/components/ui/button"
import { AuctionStatus } from "@/enums/enum"
import { useAuction } from "@/hooks/useAuction"
import { getBoliError, type LiveAuction, runAuctionRequest } from "@/lib/auction"
import { cn, formatCurrency, formatDateAndTime, formatTime } from "@/lib/utils"
import { auctionService } from "@/services/auctionService"

/** User page: watch the auction of one of your groups and place your own boli. */
const UserAuctionPage = ({ groupId }: { groupId: string }) => {
  const { auction, error, isReconnecting, reload } = useAuction(groupId)

  if (!auction) return <AuctionPlaceholder error={error} onRetry={reload} />

  const idle = getIdleMessage(auction)

  return (
    <div className="space-y-6">
      <AuctionHeader auction={auction} isReconnecting={isReconnecting} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <AuctionStage auction={auction} idleTitle={idle.title} idleText={idle.text} />
          <MyBoliForm auction={auction} />
        </div>
        <BoliHistory auction={auction} />
      </div>

      <AuctionAmounts auction={auction} />
    </div>
  )
}

/** What the panel says while no auction is running. */
function getIdleMessage(auction: LiveAuction) {
  if (auction.status === AuctionStatus.Cancelled) {
    return {
      title: "This auction was cancelled",
      text: auction.canStart ? "Nobody won. The Admin can start it again today, and this page will show it." : "Nobody won this auction.",
    }
  }

  const at = auction.chittiTime ? ` at ${formatTime(auction.chittiTime)}` : ""

  if (auction.canStart) return { title: `The auction is today${at}`, text: "Waiting for the Admin to start it. Keep this page open, it updates by itself." }
  if (auction.opensInMs !== null && auction.chittiTime) return { title: `The auction is today${at}`, text: "The Admin can start it from this time. Keep this page open, it updates by itself." }
  if (!auction.auctionDate) return { title: "No more auctions", text: "This group has finished all its cycles." }

  return { title: `Next auction on ${formatDateAndTime(auction.auctionDate, auction.chittiTime)}`, text: "Come back on this day to place your boli." }
}

type MyStatus = { tone: "info" | "good" | "warning"; text: string }

/** Tells the user where they stand right now. */
function getMyStatus(auction: LiveAuction): MyStatus {
  const { status, myMemberId } = auction
  const highest = auction.bolis[0]
  const isMine = highest?.memberId === myMemberId
  const minimum = formatCurrency(auction.minimumBoli)
  const wonInCycle = auction.members.find((member) => member.memberId === myMemberId)?.wonInCycle ?? null

  if (status === AuctionStatus.Sold && highest) {
    return isMine
      ? { tone: "good", text: `You won! You receive ${formatCurrency(auction.winnerReceives ?? 0)} this month.` }
      : { tone: "info", text: `${highest.memberName} won this auction. You save ${formatCurrency(auction.memberSaves ?? 0)} this month.` }
  }

  if (wonInCycle !== null) return { tone: "info", text: `You already won in cycle ${wonInCycle}. You can watch, but you cannot place a boli.` }
  if (status === AuctionStatus.Cancelled) return { tone: "info", text: "This auction was cancelled, so its bolis do not count." }
  if (status === AuctionStatus.Scheduled) return { tone: "info", text: "You can place your boli when the auction starts." }
  if (status === AuctionStatus.Paused) return { tone: "warning", text: "The Admin paused the auction. You can place a boli when it continues." }
  if (!highest) return { tone: "info", text: `Nobody has placed a boli yet. Start with ${minimum} or more.` }
  if (isMine) return { tone: "good", text: `You have the highest boli. If nobody goes higher, you receive ${formatCurrency(auction.winnerReceives ?? 0)}.` }

  return auction.bolis.some((boli) => boli.memberId === myMemberId)
    ? { tone: "warning", text: `${highest.memberName} went higher than you. Place ${minimum} or more to win.` }
    : { tone: "info", text: `${highest.memberName} has the highest boli. Place ${minimum} or more to beat it.` }
}

const STATUS_STYLES = {
  info: { icon: Info, className: "border-border bg-canvas/60 text-ink-soft" },
  good: { icon: CircleCheck, className: "border-leaf bg-tint/70 text-teal-strong" },
  warning: { icon: CircleAlert, className: "border-amber-200 bg-amber-50 text-amber-700" },
}

function MyBoliForm({ auction }: { auction: LiveAuction }) {
  const [amount, setAmount] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isPlacing, setIsPlacing] = useState(false)

  const status = getMyStatus(auction)
  const { icon: StatusIcon, className: statusClassName } = STATUS_STYLES[status.tone]
  const canPlace = auction.status === AuctionStatus.Live
    && auction.bolis[0]?.memberId !== auction.myMemberId
    && auction.members.some((member) => member.memberId === auction.myMemberId && member.wonInCycle === null)
  const isGoodAmount = canPlace && amount !== "" && getBoliError(auction, auction.myMemberId, Number(amount)) === null

  const changeAmount = (value: string) => {
    setAmount(value)
    setError(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!auction.auctionId || isPlacing) return

    const { auctionId } = auction
    const boliError = getBoliError(auction, auction.myMemberId, Number(amount))
    if (boliError) {
      setError(boliError)
      return
    }

    setIsPlacing(true)
    const requestError = await runAuctionRequest(() => auctionService.placeBoli(auctionId, Number(amount)), "Your boli was not placed. Please try again.")
    setIsPlacing(false)
    setError(requestError)
    if (!requestError) setAmount("")
  }

  return (
    <section className="rounded-xl border border-brand bg-surface p-5 shadow-sm sm:p-6">
      <h2 className="text-base font-bold text-brand-ink">Your boli</h2>

      <p className={cn("mt-3 flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-medium", statusClassName)}>
        <StatusIcon className="mt-0.5 size-4 shrink-0" />
        {status.text}
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-5">
        <fieldset disabled={!canPlace} className="grid gap-4 disabled:opacity-60 sm:grid-cols-2 sm:items-end">
          <BoliAmountInput auction={auction} value={amount} onChange={changeAmount} error={error} />
          <Button type="submit" disabled={isPlacing} className="h-11 gap-2 rounded-xl font-semibold hover:bg-primary-hover">
            <Gavel className="size-4" /> {isPlacing ? "Placing..." : "Place my boli"}
          </Button>
          <QuickRaises auction={auction} onPick={changeAmount} />
        </fieldset>

        {/* The line keeps its space, so the form does not move while typing. */}
        <p id="boli-error" role={error ? "alert" : undefined} className={cn("mt-3 min-h-5 text-sm", error ? "font-medium text-red-700" : "text-ink-muted")}>
          {error ?? (isGoodAmount && `If you win with ${formatCurrency(Number(amount))}, you receive ${formatCurrency(auction.potAmount - Number(amount))}.`)}
        </p>
      </form>
    </section>
  )
}

export default UserAuctionPage

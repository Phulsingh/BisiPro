import { type FormEvent, useState } from "react"
import { CircleAlert, CircleCheck, Gavel, Info, RotateCcw } from "lucide-react"

import {
  AuctionAmounts,
  AuctionStage,
  BoliAmountInput,
  BoliHistory,
  QuickRaises,
} from "@/components/LiveAuction"
import { Button } from "@/components/ui/button"
import { useAuctionDemo } from "@/hooks/useAuctionDemo"
import {
  auctionGroup,
  type AuctionState,
  getBoliError,
  getMemberName,
  getMinimumBoli,
  getPayout,
  MY_MEMBER_ID,
} from "@/lib/auctionDemo"
import { cn, formatCurrency } from "@/lib/utils"

const UserAuctionPage = () => {
  const [auction, dispatch] = useAuctionDemo()

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-page-title font-bold tracking-tight text-brand-ink">Live Auction</h1>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
              Sample data
            </span>
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            {auctionGroup.name}, cycle {auctionGroup.cycle} of {auctionGroup.totalCycles}. The highest boli after 1, 2, 3 wins.
          </p>
        </div>

        {auction.phase === "sold" && (
          <Button variant="outline" onClick={() => dispatch({ type: "start" })} className="h-10 gap-2 self-start rounded-xl border-border bg-surface px-4 font-semibold text-ink-soft sm:self-center">
            <RotateCcw className="size-4" /> Play sample again
          </Button>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <AuctionStage
            auction={auction}
            myMemberId={MY_MEMBER_ID}
            readyTitle="Your group's auction is open"
            readyText="Place a boli to get this month's pot. If nobody goes higher by the end of 3, you win."
            startLabel="Join auction"
            onStart={() => dispatch({ type: "start" })}
          />
          <MyBoliForm auction={auction} onPlace={(amount) => dispatch({ type: "boli", memberId: MY_MEMBER_ID, amount })} />
        </div>
        <BoliHistory bolis={auction.bolis} phase={auction.phase} myMemberId={MY_MEMBER_ID} />
      </div>

      <AuctionAmounts auction={auction} />
    </div>
  )
}

type MyStatus = { tone: "info" | "good" | "warning"; text: string }

/** Tells the user where they stand right now. */
function getMyStatus(auction: AuctionState): MyStatus {
  const highest = auction.bolis[0]
  const isMine = highest?.memberId === MY_MEMBER_ID
  const minimum = formatCurrency(getMinimumBoli(auction))

  if (auction.phase === "ready") return { tone: "info", text: "Join the auction to place your boli." }
  if (!highest) return { tone: "info", text: `Nobody has placed a boli yet. Start with ${minimum} or more.` }

  const payout = getPayout(highest.amount)
  const highestName = getMemberName(highest.memberId)

  if (auction.phase === "sold") {
    return isMine
      ? { tone: "good", text: `You won! You receive ${formatCurrency(payout.winnerReceives)} this month.` }
      : { tone: "info", text: `${highestName} won this auction. You save ${formatCurrency(payout.memberSaves)} this month.` }
  }

  if (isMine) {
    return { tone: "good", text: `You have the highest boli. If nobody goes higher, you receive ${formatCurrency(payout.winnerReceives)}.` }
  }

  return auction.bolis.some((boli) => boli.memberId === MY_MEMBER_ID)
    ? { tone: "warning", text: `${highestName} went higher than you. Place ${minimum} or more to win.` }
    : { tone: "info", text: `${highestName} has the highest boli. Place ${minimum} or more to beat it.` }
}

const STATUS_STYLES = {
  info: { icon: Info, className: "border-border bg-canvas/60 text-ink-soft" },
  good: { icon: CircleCheck, className: "border-leaf bg-tint/70 text-teal-strong" },
  warning: { icon: CircleAlert, className: "border-amber-200 bg-amber-50 text-amber-700" },
}

function MyBoliForm({ auction, onPlace }: { auction: AuctionState; onPlace: (amount: number) => void }) {
  const [amount, setAmount] = useState("")
  const [error, setError] = useState<string | null>(null)

  const status = getMyStatus(auction)
  const { icon: StatusIcon, className: statusClassName } = STATUS_STYLES[status.tone]
  const canPlace = auction.phase === "live" && auction.bolis[0]?.memberId !== MY_MEMBER_ID
  const isGoodAmount = canPlace && amount !== "" && getBoliError(auction, MY_MEMBER_ID, Number(amount)) === null

  const changeAmount = (value: string) => {
    setAmount(value)
    setError(null)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const boliError = getBoliError(auction, MY_MEMBER_ID, Number(amount))
    setError(boliError)
    if (boliError) return

    onPlace(Number(amount))
    setAmount("")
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
          <Button type="submit" className="h-11 gap-2 rounded-xl font-semibold hover:bg-primary-hover">
            <Gavel className="size-4" /> Place my boli
          </Button>
          <QuickRaises auction={auction} onPick={changeAmount} />
        </fieldset>

        {/* The line keeps its space, so the form does not move while typing. */}
        <p id="boli-error" role={error ? "alert" : undefined} className={cn("mt-3 min-h-5 text-sm", error ? "font-medium text-red-700" : "text-ink-muted")}>
          {error ?? (isGoodAmount && `If you win with ${formatCurrency(Number(amount))}, you receive ${formatCurrency(getPayout(Number(amount)).winnerReceives)}.`)}
        </p>
      </form>
    </section>
  )
}

export default UserAuctionPage

import { type FormEvent, useState } from "react"
import { ChevronDown, Gavel, Pause, Play, RotateCcw } from "lucide-react"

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
  auctionMembers,
  type AuctionState,
  eligibleMembers,
  getBoliError,
  getMinimumBoli,
} from "@/lib/auctionDemo"
import { formatCurrency } from "@/lib/utils"

const AuctionPage = () => {
  const [auction, dispatch] = useAuctionDemo()
  const isLive = auction.phase === "live"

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

        <div className="flex gap-2">
          {isLive && (
            <Button variant="outline" onClick={() => dispatch({ type: "pause" })} className="h-10 gap-2 rounded-xl border-border bg-surface px-4 font-semibold text-ink-soft">
              <Pause className="size-4" /> Pause
            </Button>
          )}
          {auction.phase === "paused" && (
            <Button onClick={() => dispatch({ type: "resume" })} className="h-10 gap-2 rounded-xl px-4 font-semibold hover:bg-primary-hover">
              <Play className="size-4" /> Resume
            </Button>
          )}
          {(auction.phase === "paused" || auction.phase === "sold") && (
            <Button variant="outline" onClick={() => dispatch({ type: "start" })} className="h-10 gap-2 rounded-xl border-border bg-surface px-4 font-semibold text-ink-soft">
              <RotateCcw className="size-4" /> Start again
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <AuctionStage
            auction={auction}
            readyTitle="Ready to start"
            readyText="Every new boli starts the count again from 1. If nobody goes higher by the end of 3, the last member wins."
            startLabel="Start auction"
            onStart={() => dispatch({ type: "start" })}
          />
          <BoliForm auction={auction} onPlace={(memberId, amount) => dispatch({ type: "boli", memberId, amount })} />
        </div>
        <BoliHistory bolis={auction.bolis} phase={auction.phase} />
      </div>

      <AuctionAmounts auction={auction} />
    </div>
  )
}

function BoliForm({ auction, onPlace }: { auction: AuctionState; onPlace: (memberId: string, amount: number) => void }) {
  const [memberId, setMemberId] = useState("")
  const [amount, setAmount] = useState("")
  const [error, setError] = useState<string | null>(null)

  const isLive = auction.phase === "live"
  const pastWinners = auctionMembers.length - eligibleMembers.length

  const changeAmount = (value: string) => {
    setAmount(value)
    setError(null)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const boliError = getBoliError(auction, memberId, Number(amount))
    setError(boliError)
    if (boliError) return

    onPlace(memberId, Number(amount))
    setAmount("")
  }

  return (
    <section className="rounded-xl border border-brand bg-surface p-5 shadow-sm sm:p-6">
      <h2 className="text-base font-bold text-brand-ink">Place a boli</h2>
      <p className="mt-0.5 text-xs text-ink-muted">
        {isLive ? `The next boli must be ${formatCurrency(getMinimumBoli(auction))} or more.` : "You can place a boli while the auction is live."}
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-5">
        <fieldset disabled={!isLive} className="grid gap-4 disabled:opacity-60 sm:grid-cols-2">
          <div>
            <label htmlFor="boli-member" className="text-sm font-semibold text-ink-soft">Member</label>
            <div className="relative mt-1.5">
              <select
                id="boli-member"
                value={memberId}
                onChange={(event) => { setMemberId(event.target.value); setError(null) }}
                className="h-11 w-full appearance-none rounded-xl border border-border bg-field pr-9 pl-3 text-sm text-ink outline-none focus:border-ring focus:ring-3 focus:ring-ring/50"
              >
                <option value="">Choose a member</option>
                {eligibleMembers.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute top-3.5 right-3 size-4 text-ink-subtle" />
            </div>
          </div>

          <BoliAmountInput auction={auction} value={amount} onChange={changeAmount} error={error} />
          <QuickRaises auction={auction} onPick={changeAmount} />

          <Button type="submit" className="h-11 gap-2 rounded-xl font-semibold hover:bg-primary-hover">
            <Gavel className="size-4" /> Place boli
          </Button>
        </fieldset>

        {error && <p id="boli-error" role="alert" className="mt-3 text-sm font-medium text-red-700">{error}</p>}
      </form>

      <p className="mt-4 text-xs text-ink-subtle">
        {pastWinners} members already won in an earlier cycle, so they are not in this list.
      </p>
    </section>
  )
}

export default AuctionPage

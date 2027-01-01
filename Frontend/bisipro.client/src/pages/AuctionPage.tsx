import { type FormEvent, useState } from "react"
import { ChevronDown, Gavel, Pause, Play, XCircle } from "lucide-react"

import {
  AuctionAmounts,
  AuctionHeader,
  AuctionPlaceholder,
  AuctionStage,
  BoliAmountInput,
  BoliHistory,
  QuickRaises,
} from "@/components/LiveAuction"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import type { ApiResponse } from "@/config/apiService"
import { AuctionStatus } from "@/enums/enum"
import { useAuction } from "@/hooks/useAuction"
import { getBoliError, type LiveAuction, runAuctionRequest } from "@/lib/auction"
import { formatCurrency, formatDateAndTime, formatTime } from "@/lib/utils"
import { auctionService } from "@/services/auctionService"

const CONTROL_ERROR = "This did not work. Please try again."

/** Admin page: start and control the auction of one group, and place bolis for its members. */
const AuctionPage = ({ groupId }: { groupId: string }) => {
  const { auction, error, isReconnecting, reload } = useAuction(groupId)
  const [isBusy, setIsBusy] = useState(false)
  const [controlError, setControlError] = useState<string | null>(null)
  const [isCancelOpen, setIsCancelOpen] = useState(false)

  if (!auction) return <AuctionPlaceholder error={error} onRetry={reload} />

  // The new state itself comes back as a live update, like it does for everyone.
  const control = async (request: () => Promise<ApiResponse<boolean>>) => {
    setIsBusy(true)
    setControlError(await runAuctionRequest(request, CONTROL_ERROR))
    setIsBusy(false)
  }

  const { auctionId, status } = auction
  const isLive = status === AuctionStatus.Live
  const isPaused = status === AuctionStatus.Paused
  const idle = getIdleMessage(auction)

  return (
    <div className="space-y-6">
      <AuctionHeader auction={auction} isReconnecting={isReconnecting}>
        {auctionId && isLive && (
          <Button variant="outline" disabled={isBusy} onClick={() => control(() => auctionService.pause(auctionId))} className="h-10 gap-2 rounded-xl border-border bg-surface px-4 font-semibold text-ink-soft">
            <Pause className="size-4" /> Pause
          </Button>
        )}
        {auctionId && isPaused && (
          <Button disabled={isBusy} onClick={() => control(() => auctionService.resume(auctionId))} className="h-10 gap-2 rounded-xl px-4 font-semibold hover:bg-primary-hover">
            <Play className="size-4" /> Resume
          </Button>
        )}
        {auctionId && (isLive || isPaused) && (
          <Button variant="destructive" disabled={isBusy} onClick={() => setIsCancelOpen(true)} className="h-10 gap-2 rounded-xl px-4 font-semibold">
            <XCircle className="size-4" /> Cancel auction
          </Button>
        )}
      </AuctionHeader>

      {controlError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-700">{controlError}</p>}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <AuctionStage
            auction={auction}
            idleTitle={idle.title}
            idleText={idle.text}
            idleAction={auction.canStart && (
              <Button disabled={isBusy} onClick={() => control(() => auctionService.start(groupId))} className="mt-5 h-11 gap-2 rounded-xl bg-white px-6 font-bold text-[#0b3a32] hover:bg-[#d9f0c9]">
                <Play className="size-4" /> {status === AuctionStatus.Cancelled ? "Start again" : "Start auction"}
              </Button>
            )}
          />
          <BoliForm auction={auction} />
        </div>
        <BoliHistory auction={auction} />
      </div>

      <AuctionAmounts auction={auction} />

      <AlertDialog open={isCancelOpen} onOpenChange={setIsCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this auction?</AlertDialogTitle>
            <AlertDialogDescription>All its bolis stop counting and nobody wins. You can start it again today.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it running</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                setIsCancelOpen(false)
                if (auctionId) void control(() => auctionService.cancel(auctionId))
              }}
            >
              Cancel auction
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/** What the panel says while no auction is running. */
function getIdleMessage(auction: LiveAuction) {
  if (auction.canStart) {
    return auction.status === AuctionStatus.Cancelled
      ? { title: "This auction was cancelled", text: "Nobody won. You can start it again today." }
      : { title: "Ready to start", text: "Every new boli starts the count again from 1. If nobody goes higher by the end of 3, the last member wins." }
  }

  if (auction.status === AuctionStatus.Cancelled) return { title: "This auction was cancelled", text: "Nobody won this auction." }
  if (auction.opensInMs !== null && auction.chittiTime) return { title: `The auction is today at ${formatTime(auction.chittiTime)}`, text: "The Start button appears here at this time." }
  if (!auction.auctionDate) return { title: "No more auctions", text: "This group has finished all its cycles." }

  return { title: `Next auction on ${formatDateAndTime(auction.auctionDate, auction.chittiTime)}`, text: "The Start button appears here on the auction day." }
}

function BoliForm({ auction }: { auction: LiveAuction }) {
  const [memberId, setMemberId] = useState("")
  const [amount, setAmount] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isPlacing, setIsPlacing] = useState(false)

  const isLive = auction.status === AuctionStatus.Live
  const eligibleMembers = auction.members.filter((member) => member.wonInCycle === null)
  const pastWinners = auction.members.length - eligibleMembers.length

  const changeAmount = (value: string) => {
    setAmount(value)
    setError(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!auction.auctionId || isPlacing) return

    const { auctionId } = auction
    const boliError = getBoliError(auction, memberId, Number(amount))
    if (boliError) {
      setError(boliError)
      return
    }

    setIsPlacing(true)
    const requestError = await runAuctionRequest(() => auctionService.placeBoli(auctionId, Number(amount), memberId), "The boli was not placed. Please try again.")
    setIsPlacing(false)
    setError(requestError)
    if (!requestError) setAmount("")
  }

  return (
    <section className="rounded-xl border border-brand bg-surface p-5 shadow-sm sm:p-6">
      <h2 className="text-base font-bold text-brand-ink">Place a boli for a member</h2>
      <p className="mt-0.5 text-xs text-ink-muted">
        {isLive ? `The next boli must be ${formatCurrency(auction.minimumBoli)} or more.` : "You can place a boli while the auction is live."}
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
                {eligibleMembers.map((member) => <option key={member.memberId} value={member.memberId}>{member.name}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute top-3.5 right-3 size-4 text-ink-subtle" />
            </div>
          </div>

          <BoliAmountInput auction={auction} value={amount} onChange={changeAmount} error={error} />
          <QuickRaises auction={auction} onPick={changeAmount} />

          <Button type="submit" disabled={isPlacing} className="h-11 gap-2 rounded-xl font-semibold hover:bg-primary-hover">
            <Gavel className="size-4" /> {isPlacing ? "Placing..." : "Place boli"}
          </Button>
        </fieldset>

        {error && <p id="boli-error" role="alert" className="mt-3 text-sm font-medium text-red-700">{error}</p>}
      </form>

      {pastWinners > 0 && (
        <p className="mt-4 text-xs text-ink-subtle">
          {pastWinners} {pastWinners === 1 ? "member has" : "members have"} already won, so they are not in this list.
        </p>
      )}
    </section>
  )
}

export default AuctionPage
